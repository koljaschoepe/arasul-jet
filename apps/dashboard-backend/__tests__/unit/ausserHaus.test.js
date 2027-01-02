/**
 * Das Ziel ausser Haus (J76): was das Backend aus `ausser-haus.sh` macht --
 * Sätze statt Fehlerarten, kein Zugang in Befehl, Protokoll oder Antwort, und
 * der Wächter, der einen Ausfall einmal meldet. Der Weg selbst (restic, SFTP,
 * S3) steht in scripts/test/sicherung-ausser-haus.sh.
 */

process.env.RATE_LIMIT_ENABLED = 'false';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { PassThrough } = require('stream');
const request = require('supertest');
const express = require('express');

const ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), 'arasul-ziel-'));
process.env.BACKUP_REPORT_PATH = path.join(ORDNER, 'backup_report.json');

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));
jest.mock('../../src/utils/auditLog', () => ({ logSecurityEvent: jest.fn() }));
jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/services/app/appStore', () => ({ spieleEin: jest.fn() }));
jest.mock('../../src/services/app/appDatenbank', () => ({
  namenFuer: (appId, stand) => `arasul_app_${appId}_${stand}`,
  sorgeFuer: jest.fn(),
}));
jest.mock('../../src/services/app/appContainer', () => ({ containerName: () => 'app' }));
jest.mock('../../src/middleware/auth', () => ({
  requireAuth: (req, _res, next) => {
    req.user = { id: 7, username: 'probe-admin', role: 'admin' };
    next();
  },
  requireRole: () => (_req, _res, next) => next(),
  ROLLEN: ['admin', 'mitarbeiter'],
}));
const mockBestaetige = jest.fn();
jest.mock('../../src/services/auth/passwordService', () => ({
  bestaetigePasswort: (...a) => mockBestaetige(...a),
}));
const mockExec = jest.fn();
jest.mock('../../src/services/core/docker', () => ({
  docker: {
    getContainer: jest.fn(() => ({
      inspect: async () => ({ State: { Running: true } }),
      exec: mockExec,
    })),
  },
  getAllServicesStatus: jest.fn(),
}));

const db = require('../../src/database');
const logger = require('../../src/utils/logger');
const { logSecurityEvent } = require('../../src/utils/auditLog');
const ausserHaus = require('../../src/services/betrieb/ausserHaus');
const waechter = require('../../src/services/betrieb/zielWaechter');
const sicherungsdienst = require('../../src/services/betrieb/sicherungsdienst');
const { maskSensitiveData } = require('../../src/middleware/audit');
const { errorHandler } = require('../../src/middleware/errorHandler');

const GEHEIM = 'sehr-geheimes-passwort';
const SFTP = { art: 'sftp', host: 'ablage.example.de', benutzer: 'firma', passwort: GEHEIM };
const S3 = {
  art: 's3',
  endpunkt: 'https://s3.example.de/',
  bucket: 'sicherung',
  zugangs_id: 'AKIAPROBE',
  geheimnis: GEHEIM,
};
const STAND = 'aaaa1111a1b2c3d4e5f60718293a4b5c6d7e8f90112233445566778899aabbcc';

/** Der Container: `antworten[letztes Wort des Befehls]` ist die Ergebniszeile. */
function container(antworten = {}) {
  mockExec.mockImplementation(async ({ Cmd }) => {
    const antwort = antworten[Cmd.at(-1)];
    return {
      start: async () => {
        const strom = new PassThrough();
        setImmediate(() =>
          strom.end(
            typeof antwort === 'string'
              ? antwort
              : antwort
                ? `[zeit] eine Zeile davor\nERGEBNIS ${JSON.stringify(antwort)}\n`
                : ''
          )
        );
        return strom;
      },
      inspect: async () => ({ ExitCode: antwort && antwort.ok === false ? 1 : 0 }),
    };
  });
}
const gerufen = () => mockExec.mock.calls.map(([o]) => o.Cmd.slice(1).join(' '));
const bericht = b => fs.writeFileSync(path.join(ORDNER, 'ziel_bericht.json'), JSON.stringify(b));
const vorStunden = h => new Date(Date.now() - h * 36e5).toISOString();
const eingerichtet = (extra = {}) => ({
  ziel: { art: 'sftp', host: 'ablage.example.de', port: 22, benutzer: 'firma' },
  eingerichtet: vorStunden(100),
  status: 'ok',
  letzte: { zeitpunkt: vorStunden(5), stand: vorStunden(6), dauer_s: 12 },
  ...extra,
});

const app = express();
app.use(express.json());
app.use('/api/backup', require('../../src/routes/admin/backup'));
app.use(errorHandler);

beforeEach(() => {
  jest.clearAllMocks();
  mockBestaetige.mockResolvedValue(true);
  db.query.mockResolvedValue({ rows: [], rowCount: 0 });
  for (const name of fs.readdirSync(ORDNER)) {
    fs.rmSync(path.join(ORDNER, name));
  }
  waechter.zuruecksetzen();
  container();
});
afterAll(() => fs.rmSync(ORDNER, { recursive: true, force: true }));

describe('Der Zustand', () => {
  test('ohne Ziel: nicht eingerichtet, und der Wächter schweigt', async () => {
    expect(await ausserHaus.zustand()).toEqual({ eingerichtet: false });
    expect((await sicherungsdienst.status()).ziel).toEqual({ eingerichtet: false });
    expect(await waechter.pruefe()).toBe(false);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('ein Fehler kommt als Satz, die letzte gelungene Übertragung bleibt', async () => {
    const seit = vorStunden(3);
    bericht(
      eingerichtet({ status: 'fehler', fehler: { art: 'voll', zeitpunkt: vorStunden(1), seit } })
    );
    const z = await ausserHaus.zustand();
    expect(z.fehler).toMatchObject({ art: 'voll', seit, text: ausserHaus.FEHLERTEXT.voll });
    expect(z.letzte.dauerSekunden).toBe(12);
  });

  test('eine Übertragung, die seit Tagen „läuft“, ist abgebrochen', async () => {
    bericht(eingerichtet({ status: 'laeuft', laeuft_seit: vorStunden(40) }));
    expect(await ausserHaus.zustand()).toMatchObject({
      status: 'fehler',
      fehler: { art: 'abgebrochen' },
    });
  });

  test('zwei Tage ohne Übertragung sind veraltet, eine laufende nicht', async () => {
    const alt = { zeitpunkt: vorStunden(60) };
    bericht(eingerichtet({ letzte: alt }));
    expect((await ausserHaus.zustand()).veraltet).toBe(true);
    bericht(eingerichtet({ letzte: alt, status: 'laeuft', laeuft_seit: vorStunden(2) }));
    expect((await ausserHaus.zustand()).veraltet).toBe(false);
  });
});

describe('Stände eines anderen Schlüssels am Ziel (J87)', () => {
  const datei = path.join(ORDNER, 'ziel_fremde.json');
  const ziel = { art: 'sftp', host: 'ablage.example.de' };
  afterEach(() => fs.rmSync(datei, { force: true }));

  it('nennt Ordner, Zahl, Alter und Größe', async () => {
    bericht({ ziel, status: 'ok' });
    const werte = {
      anzahl: 2,
      bytes: 4096,
      aeltester: '2026-06-01T00:00:00Z',
      neuester: '2026-09-26T00:00:00Z',
    };
    const staende = [{ name: 'staende-00112233445566aa', ...werte }, { name: '../etc' }];
    fs.writeFileSync(datei, JSON.stringify({ zeitpunkt: '2027-01-02T02:00:00Z', staende }));
    expect((await ausserHaus.zustand()).fremde).toEqual({
      geprueft: '2027-01-02T02:00:00Z',
      liste: [{ ordner: 'arasul-sicherung/staende-00112233445566aa', ...werte }],
    });
  });

  it('sagt „unbekannt“ statt „keine“, solange niemand nachsah', async () => {
    bericht({ ziel, status: 'neu' });
    expect((await ausserHaus.zustand()).fremde).toBeNull();
  });
});

describe('Der Wächter', () => {
  test('meldet einen Ausfall einmal, den nächsten wieder', async () => {
    const mit = seit =>
      bericht(eingerichtet({ status: 'fehler', fehler: { art: 'anmeldung', seit } }));
    mit('2026-12-30T02:00:00Z');
    expect(await waechter.pruefe()).toBe(true);
    expect(await waechter.pruefe()).toBe(false);
    const einfuegen = db.query.mock.calls.filter(([sql]) => sql.includes('INSERT'));
    expect(einfuegen).toHaveLength(1);
    expect(einfuegen[0][1][1]).toContain('Die Sicherung auf dem Gerät läuft weiter.');
    mit('2027-01-02T02:00:00Z');
    expect(await waechter.pruefe()).toBe(true);
  });

  test('nach einem Neustart steht die Meldung schon in der Tabelle', async () => {
    bericht(eingerichtet({ status: 'fehler', fehler: { art: 'voll', seit: 'x' } }));
    db.query.mockResolvedValue({ rows: [{}] });
    expect(await waechter.pruefe()).toBe(false);
    expect(db.query).toHaveBeenCalledTimes(1);
  });
});

describe('Die Routen', () => {
  test('prüfen: der Fingerabdruck zum Bestätigen, kein Zugang im Befehl', async () => {
    container({
      pruefen: { ok: false, art: 'hostschluessel_bestaetigen', fingerabdruck: 'SHA256:abc' },
    });
    const res = await request(app).post('/api/backup/ziel/pruefen').send({ ziel: SFTP });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      erfolg: false,
      art: 'hostschluessel_bestaetigen',
      fingerabdruck: 'SHA256:abc',
    });
    const [{ Cmd, Env }] = mockExec.mock.calls[0];
    expect(Cmd.join(' ')).not.toContain(GEHEIM);
    expect(JSON.parse(Env[0].replace('ARASUL_ZIEL=', ''))).toMatchObject({ port: 22, pfad: '' });
  });

  test.each([
    ['Umbruch im Benutzer', { ...SFTP, benutzer: 'x\nProxyCommand id' }],
    ['Strich vor dem Server', { ...SFTP, host: '-oProxyCommand=id' }],
    ['.. im Ordner', { ...SFTP, pfad: 'a/../../b' }],
    ['kein Zugang', { ...SFTP, passwort: undefined }],
    ['S3 ohne TLS', { ...S3, endpunkt: 'http://s3.example.de' }],
    ['Pfad im Endpunkt', { ...S3, endpunkt: 'https://s3.example.de/x' }],
  ])('abgewiesen: %s', async (_name, ziel) => {
    const res = await request(app).post('/api/backup/ziel/pruefen').send({ ziel });
    expect(res.status).toBe(400);
    expect(mockExec).not.toHaveBeenCalled();
  });

  test('eintragen verlangt das Passwort, überträgt gleich und verrät nichts', async () => {
    container({ setzen: { ok: true, staende: 0, neuester: null, wartet: false } });
    const ohne = await request(app).put('/api/backup/ziel').send({ ziel: S3 });
    expect(ohne.status).toBe(400);
    const res = await request(app).put('/api/backup/ziel').send({ ziel: S3, passwort: 'p' });
    expect(res.status).toBe(200);
    expect(gerufen()).toEqual(['setzen', 'anstossen']);
    const spuren = JSON.stringify([
      res.body,
      logSecurityEvent.mock.calls,
      logger.info.mock.calls,
      logger.warn.mock.calls,
      logger.error.mock.calls,
    ]);
    expect(spuren).not.toContain(GEHEIM);
    expect(spuren).not.toContain('AKIAPROBE');
  });

  test('scheitert das Eintragen, ist es ein 409 mit Satz und Art', async () => {
    container({ setzen: { ok: false, art: 'hostschluessel', fingerabdruck: 'SHA256:neu' } });
    const res = await request(app).put('/api/backup/ziel').send({ ziel: SFTP, passwort: 'p' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe(ausserHaus.FEHLERTEXT.hostschluessel);
    expect(res.body.error.details).toEqual({ art: 'hostschluessel', fingerabdruck: 'SHA256:neu' });
  });

  test('unbekannte Stände am Ziel: übertragen nur mit Entscheidung', async () => {
    bericht(eingerichtet({ status: 'wartet', wartet: true }));
    expect((await request(app).post('/api/backup/ziel/uebertragen').send({})).status).toBe(409);
    const res = await request(app).post('/api/backup/ziel/uebertragen').send({ fortsetzen: true });
    expect(res.status).toBe(202);
    expect(gerufen()).toEqual(['fortsetzen', 'anstossen']);
  });

  test('der Schlüssel: mit Passwort, ohne Zwischenspeicher, nach dem Bestätigen nicht mehr', async () => {
    container({ schluessel: { ok: true, code: 'ABCD-EFGH' } });
    const res = await request(app).post('/api/backup/ziel/schluessel').send({ passwort: 'p' });
    expect(res.body.data.code).toBe('ABCD-EFGH');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(JSON.stringify(logSecurityEvent.mock.calls)).not.toContain('ABCD');
    container({ schluessel: { ok: false, art: 'schon_bestaetigt' } });
    const danach = await request(app).post('/api/backup/ziel/schluessel').send({ passwort: 'p' });
    expect(danach.status).toBe(409);
  });

  test('leerer Server: Stände mit dem Code, dann das ganze Gerät vom Ziel', async () => {
    bericht(eingerichtet({ status: 'wartet' }));
    container({
      staende: {
        ok: true,
        staende: [{ id: STAND, kurz: 'aaaa1111', zeit: '2026-12-30T01:00:00Z', inhalt: null }],
      },
    });
    const liste = await request(app)
      .post('/api/backup/ziel/staende')
      .send({ wiederherstellungscode: 'ABCD-EFGH' });
    expect(liste.body.data).toMatchObject([{ id: STAND }]);
    expect(mockExec.mock.calls[0][0].Env).toEqual(['ARASUL_WIEDERHERSTELLUNGSCODE=ABCD-EFGH']);

    mockExec.mockClear();
    await sicherungsdienst.stelleWiederHer({
      stand: STAND,
      quelle: 'ziel',
      wiederherstellungscode: 'ABCD-EFGH',
    });
    // Das Geheimnis des alten Servers zuerst: danach könnte das Ziel weg sein.
    expect(gerufen()).toEqual([
      `--jwt-geheimnis --stand ${STAND} --quelle ziel`,
      `--stand ${STAND} --quelle ziel`,
      'fortsetzen',
    ]);
  });

  test('kommt eine App nicht zurück, geht der zweite Faktor trotzdem', async () => {
    const { encryptToken, decryptToken } = require('../../src/utils/tokenCrypto');
    const vorher = process.env.JWT_SECRET;
    const altes = 'das-geheimnis-des-alten-servers-32-zeichen';
    process.env.JWT_SECRET = altes;
    const wert = encryptToken('TOTP');
    process.env.JWT_SECRET = 'das-geheimnis-des-neuen-servers-32-zeichen';
    bericht(eingerichtet({ status: 'wartet' }));
    mockExec.mockImplementation(async ({ Cmd }) => ({
      start: async () => {
        const strom = new PassThrough();
        const jwt = Cmd.includes('--jwt-geheimnis');
        setImmediate(() =>
          strom.end(jwt ? `ERGEBNIS jwt=${Buffer.from(altes).toString('base64')}\n` : 'teilweise')
        );
        return strom;
      },
      inspect: async () => ({ ExitCode: Cmd.includes('--jwt-geheimnis') ? 0 : 1 }),
    }));
    let neu = null;
    db.query.mockImplementation(async (sql, werte) => {
      if (/^\s*UPDATE/.test(sql)) {
        neu = werte.find(w => Buffer.isBuffer(w) || typeof w === 'string');
        return { rows: [], rowCount: 1 };
      }
      return { rows: /zweiter_faktor/.test(sql) ? [{ zeile: '(0,1)', wert }] : [], rowCount: 0 };
    });
    const ergebnis = await sicherungsdienst.stelleWiederHer({
      stand: STAND,
      quelle: 'ziel',
      wiederherstellungscode: 'ABCD-EFGH',
    });
    expect(ergebnis.erfolg).toBe(false);
    expect(decryptToken(neu)).toBe('TOTP');
    process.env.JWT_SECRET = vorher;
  });

  test('ohne eingerichtetes Ziel gibt es diese Quelle nicht', async () => {
    const res = await request(app).get('/api/backup/staende?quelle=ziel');
    expect(res.status).toBe(409);
  });
});

test('das Anfrageprotokoll schwärzt jeden Zugang', () => {
  const text = JSON.stringify(
    maskSensitiveData({ ziel: { ...SFTP, ...S3, ssh_schluessel: GEHEIM } })
  );
  expect(text).not.toContain(GEHEIM);
  expect(text).not.toContain('AKIAPROBE');
});
