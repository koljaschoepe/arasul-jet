/**
 * Der Fristwächter (J80): eine Meldung, bevor das Gerät zum ersten Mal Stände
 * von vor einer Änderung löscht, und nur eine.
 */
jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn() }));
jest.mock('../../src/services/betrieb/sicherungsdienst', () => ({ status: jest.fn() }));

const db = require('../../src/database');
const { status } = require('../../src/services/betrieb/sicherungsdienst');
const waechter = require('../../src/services/betrieb/fristWaechter');

const inTagen = n => new Date(Date.now() + n * 864e5).toISOString();
const frist = (loeschtAb, betroffen = 3) =>
  status.mockResolvedValue({
    staende: {
      aufbewahrung: { vorherTage: 90 },
      vorherFrist: { angekuendigt: inTagen(0), loeschtAb, betroffen },
    },
  });
const eingefuegt = () => db.query.mock.calls.filter(([sql]) => sql.includes('INSERT'));

beforeEach(() => {
  jest.clearAllMocks();
  waechter.zuruecksetzen();
  db.query.mockResolvedValue({ rows: [] });
});

test('meldet einmal, mit Tag und Frist, und nicht als Störung', async () => {
  frist('2099-01-16T01:00:00Z');
  expect(await waechter.pruefe()).toBe(true);
  expect(await waechter.pruefe()).toBe(false);
  expect(eingefuegt()).toHaveLength(1);
  const [sql, [, text, metadata]] = eingefuegt()[0];
  expect(sql).toContain("'info'");
  expect(text).toContain('Ab dem 16. Januar 2099');
  expect(text).toContain('älter als 90 Tage');
  expect(JSON.parse(metadata)).toEqual({ frist: '2099-01-16T01:00:00Z', betroffen: 3 });
});

test('meldet die Frist der Kopien von vor einem Zurückholen für sich', async () => {
  const loeschtAb = '2099-01-16T01:00:00Z';
  status.mockResolvedValue({
    staende: { aufbewahrung: { vorherTage: 90 }, vorherFrist: { loeschtAb, betroffen: 3 } },
    weitereKopien: { vorZurueckholen: { tage: 90, frist: { loeschtAb, betroffen: 1 } } },
  });
  expect(await waechter.pruefe()).toBe(true);
  expect(await waechter.pruefe()).toBe(false);
  expect(eingefuegt()).toHaveLength(2);
  const [, [, text, metadata]] = eingefuegt()[1];
  expect(text).toContain('löscht das Gerät Kopien, die es vor einem Zurückholen angelegt hat');
  expect(JSON.parse(metadata)).toEqual({ frist: `kopien:${loeschtAb}`, betroffen: 1 });
});

test('nach einem Neustart nicht noch einmal', async () => {
  frist(inTagen(5));
  db.query.mockResolvedValue({ rows: [{ '?column?': 1 }] });
  expect(await waechter.pruefe()).toBe(false);
  expect(eingefuegt()).toHaveLength(0);
});

test('schweigt ohne Ankündigung, nach dem Tag und bei einem Fehler', async () => {
  status.mockResolvedValue({ staende: null });
  expect(await waechter.pruefe()).toBe(false);
  frist(inTagen(-1));
  expect(await waechter.pruefe()).toBe(false);
  status.mockRejectedValue(new Error('kaputt'));
  expect(await waechter.pruefe()).toBe(false);
  expect(db.query).not.toHaveBeenCalled();
});
