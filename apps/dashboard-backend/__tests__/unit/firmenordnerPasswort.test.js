/**
 * Wann das Passwort der Anmeldung im Firmenordner gilt (J75): nicht mit zweitem
 * Faktor und nicht, solange im oeffentlichen Betrieb das Startpasswort steht.
 */
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-secret-key-for-jwt-testing-minimum-32-chars';

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const db = require('../../src/database');
const verwaltung = require('../../src/services/firmenordner/ordnerVerwaltung');

const MENSCH = { benutzerId: 1, username: 'mia', email: null, passwort: 'das-der-anmeldung' };

/** Ein Mensch und seine Zeile im Spiegel; `stand` haelt fest, was geschrieben wird. */
function geraet({ gespiegelt = true, faktor = false, vomAdmin = false, rolle = 'mitarbeiter' } = {}) {
  const stand = { gespiegelt, offen: null, davor: false };
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('SELECT * FROM public.firmenordner_nutzer')) {
      return {
        rows: [
          {
            user_id: 1,
            dienst_id: 'u-1',
            dienst_name: 'mia',
            passwort_gespiegelt: stand.gespiegelt,
            passwort_davor_moeglich: stand.davor,
          },
        ],
      };
    }
    if (sql.includes('AS zweiter_faktor')) {
      return { rows: [{ passwort_vom_admin: vomAdmin, role: rolle, zweiter_faktor: faktor }] };
    }
    if (sql.includes('SELECT f.user_id FROM public.firmenordner_nutzer')) {
      return {
        rows: (stand.gespiegelt || stand.davor) && (faktor || vomAdmin || (params[0] && rolle === 'admin')) ? [{ user_id: 1 }] : [],
      };
    }
    if (sql.includes('SET passwort_gespiegelt')) {
      [, stand.gespiegelt, stand.offen, stand.davor] = params;
    }
    return { rows: [], rowCount: 1 };
  });
  return stand;
}

/** Die Passwoerter, die an den Dienst gingen. */
const gesetzt = () =>
  global.fetch.mock.calls.map(([, opt]) => JSON.parse(opt.body).passwordProfile.password);

beforeEach(() => {
  db.query.mockReset();
  process.env.COMPOSE_PROFILES = 'firmenordner';
  process.env.FIRMENORDNER_INTERN = 'http://firmenordner:9200';
  process.env.FIRMENORDNER_ADMIN_PASSWORT = 'geheim';
  delete process.env.ARASUL_ZUGANG;
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 204, text: async () => '' });
});

afterAll(() => {
  for (const name of [
    'COMPOSE_PROFILES',
    'FIRMENORDNER_INTERN',
    'FIRMENORDNER_ADMIN_PASSWORT',
    'ARASUL_ZUGANG',
  ]) {
    delete process.env[name];
  }
});

test('ohne zweiten Faktor geht ein neues Passwort herueber wie immer', async () => {
  const stand = geraet();
  await verwaltung.spiegleNutzer(MENSCH);
  expect(gesetzt()).toEqual(['das-der-anmeldung']);
  expect(stand.gespiegelt).toBe(true);
});

test('das Startpasswort geht im Firmennetz herueber, im oeffentlichen Betrieb nicht', async () => {
  const stand = geraet({ vomAdmin: true });
  await verwaltung.spiegleNutzer(MENSCH);
  expect(gesetzt()).toEqual(['das-der-anmeldung']);

  process.env.ARASUL_ZUGANG = 'oeffentlich';
  await verwaltung.spiegleNutzer(MENSCH);
  expect(gesetzt()[1]).not.toBe('das-der-anmeldung');
  expect(stand.gespiegelt).toBe(false);
});

test('ein Administrator ohne zweiten Faktor: oeffentlich gilt sein Passwort dort nicht (J71)', async () => {
  const stand = geraet({ rolle: 'admin' });
  await verwaltung.spiegleNutzer(MENSCH);
  expect(gesetzt()).toEqual(['das-der-anmeldung']);

  process.env.ARASUL_ZUGANG = 'oeffentlich';
  await verwaltung.trenneUebrige();
  expect(gesetzt()).toHaveLength(2);
  expect(gesetzt()[1]).not.toBe('das-der-anmeldung');
  expect(stand.gespiegelt).toBe(false);
});

test('mit zweitem Faktor wird das gespiegelte Passwort einmal ersetzt, danach nichts mehr', async () => {
  const stand = geraet({ faktor: true });
  await verwaltung.spiegleBeiAnmeldung(MENSCH);
  expect(gesetzt()).toHaveLength(1);
  expect(gesetzt()[0]).not.toBe('das-der-anmeldung');
  expect(stand.gespiegelt).toBe(false);

  // Ein eigenes Ordner-Passwort bleibt bei Anmeldung und Passwortwechsel stehen.
  await verwaltung.setzeEigenesPasswort(1, 'nur-fuer-den-ordner');
  await verwaltung.spiegleBeiAnmeldung(MENSCH);
  await verwaltung.spiegleNutzer(MENSCH);
  expect(gesetzt()).toHaveLength(2);
  expect(gesetzt()[1]).toBe('nur-fuer-den-ordner');
});

test('stand der Dienst, holt der naechste Lauf es nach', async () => {
  const stand = geraet({ faktor: true });
  global.fetch.mockRejectedValue(new Error('ECONNREFUSED'));
  await verwaltung.trennePasswort(1);
  expect(stand).toMatchObject({ gespiegelt: false, davor: true });
  expect(stand.offen).toMatch(/ging nicht/);

  global.fetch.mockResolvedValue({ ok: true, status: 204, text: async () => '' });
  await verwaltung.trenneUebrige();
  expect(stand).toEqual({ gespiegelt: false, offen: null, davor: false });

  const bis = global.fetch.mock.calls.length;
  await verwaltung.trenneUebrige();
  expect(global.fetch.mock.calls).toHaveLength(bis);
});

test('ein Passwortwechsel waehrend der Dienst steht laesst das alte nicht stehen', async () => {
  const stand = geraet({ vomAdmin: true });
  process.env.ARASUL_ZUGANG = 'oeffentlich';
  global.fetch.mockRejectedValue(new Error('ECONNREFUSED'));
  await verwaltung.spiegleNutzer(MENSCH);
  expect(stand).toMatchObject({ gespiegelt: false, davor: true });

  global.fetch.mockResolvedValue({ ok: true, status: 204, text: async () => '' });
  const bis = global.fetch.mock.calls.length;
  await verwaltung.trenneUebrige();
  expect(global.fetch.mock.calls).toHaveLength(bis + 1);
  expect(stand).toEqual({ gespiegelt: false, offen: null, davor: false });
});

test('beim Einschalten wird das Passwort immer ersetzt', async () => {
  geraet({ gespiegelt: false, faktor: true });
  await verwaltung.trennePasswort(1);
  expect(global.fetch).not.toHaveBeenCalled();
  await verwaltung.trennePasswort(1, { immer: true });
  expect(gesetzt()).toHaveLength(1);
});

test('der Lauf wirft nie', async () => {
  db.query.mockRejectedValue(new Error('db weg'));
  await expect(verwaltung.trenneUebrige()).resolves.toBeUndefined();
});
