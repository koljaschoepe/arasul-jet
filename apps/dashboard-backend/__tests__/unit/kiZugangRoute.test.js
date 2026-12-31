/**
 * Die Routen des KI-Zugangs (J67): wer sie ruft, was hineingeht und dass der
 * Schluessel nie herauskommt.
 */

const request = require('supertest');

jest.mock('../../src/database', () => ({
  query: jest.fn(),
  initialize: jest.fn().mockResolvedValue(true),
  getPoolStats: jest.fn().mockReturnValue({ total: 10, idle: 5, waiting: 0 }),
}));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));
jest.mock('../../src/utils/auditLog', () => ({
  ...jest.requireActual('../../src/utils/auditLog'),
  logSecurityEvent: jest.fn(),
}));

const db = require('../../src/database');
const logger = require('../../src/utils/logger');
const { logSecurityEvent } = require('../../src/utils/auditLog');
const { app } = require('../../src/server');
const { invalidateUserCache } = require('../../src/middleware/auth');
const { generateTestToken, setupAuthMocks, mockUser } = require('../helpers/authMock');

const SCHLUESSEL = 'sk-probe-geheim-1234';
const LEIB = {
  name: 'Probe',
  basis_url: 'https://ki.example/v1',
  schluessel: SCHLUESSEL,
  modell_text: 'text-1',
};
let zeile;

/** Die Tabelle als eine Zeile im Speicher, dazu die Anmeldung. */
function stelle(rolle) {
  invalidateUserCache(mockUser.id);
  setupAuthMocks(db, { user: { ...mockUser, role: rolle } });
  const anmeldung = db.query.getMockImplementation();
  db.query.mockImplementation((sql, werte) => {
    if (!/ki_zugang/.test(sql)) {
      return anmeldung(sql, werte);
    }
    if (/^INSERT/.test(sql.trim())) {
      zeile = {
        name: werte[0],
        basis_url: werte[1],
        endet_auf: werte[3],
        modell_text: werte[4],
        modell_bild: werte[5],
        gleichzeitig: werte[6],
        schluessel_hinterlegt: werte[2] !== null,
      };
    }
    if (/^DELETE/.test(sql.trim())) {
      const rowCount = zeile ? 1 : 0;
      zeile = null;
      return Promise.resolve({ rows: [], rowCount });
    }
    return Promise.resolve({ rows: zeile ? [zeile] : [], rowCount: zeile ? 1 : 0 });
  });
}
const ruf = (verb, pfad = '', leib) => {
  const anfrage = request(app)
    [verb](`/api/ki-zugang${pfad}`)
    .set('Authorization', `Bearer ${generateTestToken()}`);
  return leib ? anfrage.send(leib) : anfrage;
};

beforeEach(() => {
  jest.clearAllMocks();
  zeile = null;
  stelle('admin');
});

it('nur ein Administrator kommt heran', async () => {
  expect((await request(app).get('/api/ki-zugang')).status).toBe(401);
  stelle('mitarbeiter');
  for (const [verb, pfad, leib] of [
    ['get', ''],
    ['put', '', LEIB],
    ['delete', ''],
    ['post', '/pruefen'],
  ]) {
    expect((await ruf(verb, pfad, leib)).status).toBe(403);
  }
  expect(zeile).toBeNull();
});

it('der Schlüssel geht nur hinein: nicht in Antwort, Datenbank, Audit oder Protokoll', async () => {
  const gesetzt = await ruf('put', '', LEIB);
  expect(gesetzt.status).toBe(200);
  // In den Tests ist lokale KI an: der Zugang ist eingetragen, benutzt wird er nicht.
  expect(gesetzt.body.data).toMatchObject({
    lokale_ki: true,
    wird_benutzt: false,
    zugang: { name: 'Probe', endet_auf: '1234', gleichzeitig: 4, schluessel_hinterlegt: true },
  });
  const gelesen = await ruf('get');
  expect(gelesen.body.data.zugang.modell_text).toBe('text-1');

  const einfuegen = db.query.mock.calls.find(([sql]) => /INSERT INTO public\.ki_zugang/.test(sql));
  expect(Buffer.isBuffer(einfuegen[1][2])).toBe(true);
  expect(einfuegen[1][2].toString('latin1')).not.toContain('geheim');
  expect(logSecurityEvent).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'ki_zugang_gesetzt' })
  );
  const spuren = JSON.stringify([
    gesetzt.body,
    gelesen.body,
    db.query.mock.calls,
    logSecurityEvent.mock.calls,
    ...Object.values(logger).map(f => f.mock.calls),
  ]);
  expect(spuren).not.toContain(SCHLUESSEL);
});

it('eine ungültige Eingabe ist 400, auch ein Umzug ohne neuen Schlüssel', async () => {
  expect((await ruf('put', '', { ...LEIB, basis_url: 'ki.example' })).status).toBe(400);
  expect((await ruf('put', '', { ...LEIB, gleichzeitig: 0 })).status).toBe(400);
  await ruf('put', '', LEIB);
  const { schluessel: _weg, ...ohne } = LEIB;
  const umzug = await ruf('put', '', { ...ohne, basis_url: 'https://anderswo.example/v1' });
  expect(umzug.status).toBe(400);
  expect(zeile.basis_url).toBe('https://ki.example/v1');
});

it('entfernen räumt die Zeile, und mit lokaler KI wird nichts geprüft', async () => {
  await ruf('put', '', LEIB);
  expect((await ruf('post', '/pruefen')).status).toBe(409);
  expect((await ruf('delete')).body.data).toEqual({ entfernt: true });
  expect((await ruf('get')).body.data.zugang).toBeNull();
});
