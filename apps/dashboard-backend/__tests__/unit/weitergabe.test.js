/**
 * Alles loeschen vor Rueckgabe oder Verkauf (J81).
 *
 * Gehalten wird, was teuer waere: dass ohne Admin, Namen, Passwort und Haken
 * nichts startet, dass der Pruefstand nie das echte Geraet trifft, dass den
 * Stand nur sieht, wer gestartet hat, und dass jeder kleinere Weg nennt, was er
 * liegen laesst.
 */
const express = require('express');
const request = require('supertest');

process.env.RATE_LIMIT_ENABLED = 'false';

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));
jest.mock('../../src/utils/auditLog', () => ({ logSecurityEvent: jest.fn().mockResolvedValue() }));

let mockRolle = 'admin';
jest.mock('../../src/middleware/auth', () => ({
  optionalAuth: (req, res, next) => next(),
  requireAuth: (req, res, next) => {
    req.user = { id: 1, username: 'inhaber', role: mockRolle };
    next();
  },
  requireRole:
    (...rollen) =>
    (req, res, next) =>
      rollen.includes(req.user?.role) ? next() : res.status(403).json({ error: {} }),
}));

jest.mock('../../src/services/werksreset/werksreset', () => ({
  geraetename: jest.fn().mockResolvedValue('orin-vorfuehrer'),
}));
let mockLaeuft = false;
jest.mock('../../src/services/betrieb/fassungsdienst', () => ({
  stand: jest.fn(async () => ({ laeuft: mockLaeuft })),
}));
let mockPraefix = '';
const mockStarte = jest.fn();
const mockErmittle = jest.fn();
jest.mock('../../src/services/betrieb/amHost', () => ({
  get PRAEFIX() {
    return mockPraefix;
  },
  SICHERER_PFAD: /^\/[A-Za-z0-9_./-]+$/,
  ermittleHost: (...a) => mockErmittle(...a),
  starteAmHost: (...a) => mockStarte(...a),
}));
const mockBestaetige = jest.fn();
jest.mock('../../src/services/auth/passwortBestaetigung', () => ({
  bestaetigeMitProtokoll: (...a) => mockBestaetige(...a),
}));

const { BESTAND, bleibt, geht } = require('../../src/services/werksreset/umfang');

const GUT = { bestaetigung: 'orin-vorfuehrer', passwort: 'geheim', kopienVerstanden: true };

/** Die Fehlerklassen der zuletzt geladenen App; `instanceof` braucht dieselben. */
let fehler;

/** Frisch geladen: die Kennung lebt im Speicher des Moduls. */
function app() {
  let routen;
  let errorHandler;
  jest.isolateModules(() => {
    routen = require('../../src/routes/admin/werksreset');
    fehler = require('../../src/utils/errors');
    ({ errorHandler } = require('../../src/middleware/errorHandler'));
  });
  const a = express();
  a.use(express.json());
  a.use('/api/werksreset', routen);
  a.use(errorHandler);
  return a;
}

beforeEach(() => {
  mockRolle = 'admin';
  mockLaeuft = false;
  mockPraefix = '';
  mockStarte.mockReset().mockResolvedValue();
  mockErmittle.mockReset().mockResolvedValue({ wurzel: '/srv/arasul', info: {} });
  mockBestaetige.mockReset().mockResolvedValue();
});

describe('Umfang', () => {
  test('jeder Posten ist auf jedem Weg entweder gelöscht oder genannt', () => {
    for (const weg of ['inhalte', 'auslieferung', 'weitergabe']) {
      expect([...geht(weg), ...bleibt(weg)].sort()).toEqual(BESTAND.map(e => e.was).sort());
    }
  });

  test('die beiden kleineren Wege nennen Firmenordner, Sicherungen, WAL, Zugang und Zertifikate', () => {
    for (const weg of ['inhalte', 'auslieferung']) {
      const text = bleibt(weg).join('\n');
      for (const wort of ['Firmenordner', 'Sicherungen', 'WAL', 'Ziel außer Haus', 'Zertifikate']) {
        expect(text).toContain(wort);
      }
    }
  });

  test('vor der Weitergabe bleiben nur Kopien, Betriebssystem und auf Wunsch die Modelle', () => {
    expect(bleibt('weitergabe', { modelleLoeschen: true })).toEqual([
      'Kopien auf Datenträgern und am Ziel außer Haus',
      'Kopien des Firmenordners auf verbundenen Rechnern',
      'Betriebssystem mit Benutzerkonten, SSH-Zugängen und Systemprotokoll',
    ]);
    expect(bleibt('weitergabe')).toContain('Heruntergeladene KI-Modelle');
    expect(bleibt('weitergabe', { lokaleKi: false })).not.toContain('Heruntergeladene KI-Modelle');
  });
});

describe('Starten', () => {
  const starte = (a, koerper) => request(a).post('/api/werksreset/weitergabe').send(koerper);

  test('ohne Administratorrechte geht nichts', async () => {
    mockRolle = 'entwickler';
    const a = app();
    await request(a).get('/api/werksreset/weitergabe').expect(403);
    await starte(a, GUT).expect(403);
    expect(mockStarte).not.toHaveBeenCalled();
  });

  test.each([
    ['ohne Passwort', { passwort: undefined }],
    ['ohne den Haken zu den Kopien', { kopienVerstanden: undefined }],
    ['mit verneintem Haken', { kopienVerstanden: false }],
  ])('%s wird abgelehnt', async (_, fehlt) => {
    await starte(app(), { ...GUT, ...fehlt }).expect(400);
    expect(mockStarte).not.toHaveBeenCalled();
  });

  test('ein falscher Name kostet keinen Passwortversuch', async () => {
    await starte(app(), { ...GUT, bestaetigung: 'orin' }).expect(400);
    expect(mockBestaetige).not.toHaveBeenCalled();
    expect(mockStarte).not.toHaveBeenCalled();
  });

  test('ein falsches Passwort startet nichts', async () => {
    const a = app();
    mockBestaetige.mockRejectedValue(new fehler.UnauthorizedError('Passwort stimmt nicht'));
    await starte(a, GUT).expect(401);
    expect(mockStarte).not.toHaveBeenCalled();
  });

  test('der Prüfstand lehnt ab: das Skript träfe das echte Gerät', async () => {
    mockPraefix = 'pruef-';
    const a = app();
    await starte(a, GUT).expect(503);
    const sicht = await request(a).get('/api/werksreset/weitergabe').expect(200);
    expect(sicht.body.moeglich).toBe(false);
    expect(sicht.body.grund).toContain('factory-reset.sh');
    expect(mockStarte).not.toHaveBeenCalled();
  });

  test('während eine Fassung eingespielt wird, wartet das Löschen', async () => {
    mockLaeuft = true;
    await starte(app(), GUT).expect(409);
    expect(mockStarte).not.toHaveBeenCalled();
  });

  test('startet das Skript als root am Host, Modelle nur auf Wunsch', async () => {
    const res = await starte(app(), GUT).expect(202);
    expect(res.body.kennung).toMatch(/^[0-9a-f]{64}$/);
    expect(mockStarte).toHaveBeenCalledWith(
      expect.objectContaining({ wurzel: '/srv/arasul' }),
      expect.objectContaining({
        skript: 'scripts/setup/factory-reset.sh',
        argumente: ['--weitergabe'],
        alsRoot: true,
      })
    );
    await starte(app(), { ...GUT, modelleLoeschen: true }).expect(202);
    expect(mockStarte.mock.calls[1][1].argumente).toEqual(['--weitergabe', '--mit-modellen']);
  });

  test('ein zweiter Start neben dem ersten wird abgelehnt, nach einem Fehlstart nicht', async () => {
    const a = app();
    mockStarte.mockRejectedValueOnce(new Error('docker weg'));
    await starte(a, GUT).expect(500);
    await starte(a, GUT).expect(202);
    await starte(a, GUT).expect(409);
  });
});

describe('Stand', () => {
  test('nur mit der Kennung des Starts, und ohne Anmeldung', async () => {
    const a = app();
    const stand = kennung => request(a).post('/api/werksreset/weitergabe/stand').send({ kennung });
    await stand('0'.repeat(64)).expect(404);
    const { body } = await request(a).post('/api/werksreset/weitergabe').send(GUT).expect(202);
    await stand('0'.repeat(64)).expect(404);
    await stand('kurz').expect(400);
    mockRolle = 'niemand';
    const res = await stand(body.kennung).expect(200);
    expect(res.body.status).toBe('laeuft');
    await request(a)
      .post('/api/werksreset/weitergabe/abgeholt')
      .send({ kennung: '0'.repeat(64) })
      .expect(404);
  });
});
