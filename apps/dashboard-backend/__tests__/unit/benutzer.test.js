/**
 * /api/benutzer (Phasen C1 und C2): der Administrator legt Benutzer an, sieht
 * sie, setzt ihr Passwort, legt sie still und loescht sie. Der Mitarbeiter
 * bekommt auf jedem dieser Wege 403.
 */
const express = require('express');
const request = require('supertest');

jest.mock('../../src/database', () => ({ query: jest.fn(), transaction: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));
jest.mock('../../src/utils/auditLog', () => ({ logSecurityEvent: jest.fn() }));
jest.mock('../../src/utils/jwt', () => ({
  blacklistAllUserTokens: jest.fn().mockResolvedValue(true),
}));
// Ohne Datenbank gibt es keine gemerkte Lizenz (J74); die Abfrage danach soll
// keine Antwort verbrauchen, die ein Test fuer sich vorbereitet hat.
jest.mock('../../src/services/app/lizenzStand', () => ({
  hole: async () => null,
  merke: async () => {},
}));
jest.mock('../../src/utils/password', () => ({
  hashPassword: jest.fn().mockResolvedValue('$hash$'),
  verifyPassword: jest.fn(),
  validatePasswordComplexity: jest.fn(() => ({ valid: true, errors: [] })),
}));

// requireAuth injiziert den Nutzer aus dem Test; requireRole ist der echte.
jest.mock('../../src/middleware/auth', () => {
  const echt = jest.requireActual('../../src/middleware/auth');
  let mockUser = null;
  return {
    __setUser: u => {
      mockUser = u;
    },
    requireAuth: (req, res, next) => {
      req.user = mockUser;
      next();
    },
    requireRole: echt.requireRole,
    ROLLEN: echt.ROLLEN,
    invalidateUserCache: jest.fn(),
  };
});

const db = require('../../src/database');
const auth = require('../../src/middleware/auth');
const licenseService = require('../../src/services/app/licenseService');
const router = require('../../src/routes/admin/benutzer');
const { errorHandler } = require('../../src/middleware/errorHandler');

function app() {
  const a = express();
  a.use(express.json());
  a.use('/api/benutzer', router);
  a.use(errorHandler);
  return a;
}

// Die Kennungen sind ZEICHENKETTEN, weil `admin_users.id` BIGSERIAL ist und
// `node-postgres` `int8` als String liefert. Bis zum 27.08.2026 stand hier eine
// Zahl, und genau deshalb sahen die Tests zwei Schutzwaelle gruen, die in
// Wirklichkeit nie griffen (`'1' === 1` ist false). Ein Mock, der etwas anderes
// liefert als die Datenbank, prueft den Code gegen eine Welt, die es nicht gibt.
const ADMIN = { id: '1', username: 'admin', role: 'admin' };
const MITARBEITER = { id: '2', username: 'mia', role: 'mitarbeiter' };

describe('/api/benutzer', () => {
  // Die aktiven Konten, die `pruefeKontenGrenze` in der Transaktion zaehlt
  // (J35). Die Sperre und die Zaehlung beantwortet der Client selbst; alles
  // andere geht an `db.query`, damit die Tests davor unveraendert lesen, was
  // geschrieben wurde.
  let aktiveKonten;
  beforeEach(() => {
    db.query.mockReset();
    db.transaction.mockReset();
    aktiveKonten = [];
    db.transaction.mockImplementation(async cb =>
      cb({
        query: jest.fn(async (sql, params) => {
          if (sql.includes('pg_advisory_xact_lock')) {
            return { rows: [] };
          }
          if (sql.includes('WHERE is_active = true ORDER BY id')) {
            return { rows: aktiveKonten.map(username => ({ username })) };
          }
          return db.query(sql, params);
        }),
      })
    );
    auth.__setUser(ADMIN);
    jest.restoreAllMocks();
  });

  test('GET listet alle Benutzer mit Rolle', async () => {
    db.query.mockResolvedValueOnce({ rows: [ADMIN, MITARBEITER] });
    const res = await request(app()).get('/api/benutzer');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[1].role).toBe('mitarbeiter');
  });

  test.each([
    ['get', '/api/benutzer'],
    ['post', '/api/benutzer'],
    ['delete', '/api/benutzer/1'],
    ['put', '/api/benutzer/1/passwort'],
    ['put', '/api/benutzer/1/aktiv'],
    ['put', '/api/benutzer/1/verwaltung'],
    ['put', '/api/benutzer/1/entwickler'],
    ['get', '/api/benutzer/1/bild'],
  ])('%s %s: Mitarbeiter bekommt 403', async (verb, pfad) => {
    auth.__setUser(MITARBEITER);
    const res = await request(app())[verb](pfad).send({});
    expect(res.status).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('POST legt eine Person an, liefert 201 und nennt das Startpasswort einmal', async () => {
    db.query.mockResolvedValueOnce({
      rows: [{ id: 7, username: 'mia.muster@firma.de', role: 'mitarbeiter' }],
    });
    const res = await request(app())
      .post('/api/benutzer')
      .send({ vorname: 'Mia', nachname: 'Muster', email: 'Mia.Muster@firma.de' });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('mitarbeiter');
    // Das Startpasswort steht NEBEN der Person, nicht in ihr, und passt zur Form.
    expect(res.body.startpasswort).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
    expect(res.body.data.startpasswort).toBeUndefined();
    // Benutzername = E-Mail in Kleinschrift; Startpasswort-Kennzeichen gesetzt.
    expect(db.query.mock.calls[0][1]).toEqual([
      'mia.muster@firma.de',
      '$hash$',
      'mia.muster@firma.de',
      'mitarbeiter',
      'Mia',
      'Muster',
    ]);
  });

  test('POST mit verwaltung: true legt einen Administrator an', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 8, username: 'a@b.de', role: 'admin' }] });
    const res = await request(app())
      .post('/api/benutzer')
      .send({ vorname: 'A', nachname: 'B', email: 'a@b.de', verwaltung: true });
    expect(res.status).toBe(201);
    expect(db.query.mock.calls[0][1][3]).toBe('admin');
  });

  test.each([
    [{ nachname: 'Muster', email: 'a@b.de' }],
    [{ vorname: 'Mia', email: 'a@b.de' }],
    [{ vorname: 'Mia', nachname: 'Muster' }],
    [{ vorname: 'Mia', nachname: 'Muster', email: 'keine-adresse' }],
    [{ vorname: 'Mia', nachname: 'Muster', email: 'a@b.de', rolle: 'viewer' }],
  ])('POST lehnt %j mit 400 ab', async body => {
    const res = await request(app()).post('/api/benutzer').send(body);
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('POST meldet eine vergebene E-Mail als 409', async () => {
    db.query.mockRejectedValueOnce(Object.assign(new Error('dup'), { code: '23505' }));
    const res = await request(app())
      .post('/api/benutzer')
      .send({ vorname: 'A', nachname: 'B', email: 'admin@firma.de' });
    expect(res.status).toBe(409);
  });

  // --- Die Grenze der Lizenz (J35) ------------------------------------------

  const NEU = { vorname: 'Vera', nachname: 'Vierte', email: 'vierte@firma.de' };

  test('POST: community traegt drei aktive Konten, das vierte ist 409 mit Hinweis auf die Lizenz', async () => {
    aktiveKonten = ['admin', 'mia', 'tom'];
    const res = await request(app()).post('/api/benutzer').send(NEU);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/keine Lizenz und trägt 3 Konten/);
    expect(res.body.error.message).toMatch(/Verwaltung → Gerät → Lizenz/);
    expect(res.body.error.message).toMatch(/https:\/\/www\.arasul\.de\/preis/);
    expect(res.body.error.details).toMatchObject({ grenze: 3, belegt: 3, stufe: 'community' });
    // Nichts geschrieben: das INSERT kommt gar nicht erst an.
    expect(db.query).not.toHaveBeenCalled();
  });

  test('POST: mit zwei aktiven Konten geht das dritte durch (der Administrator zaehlt mit)', async () => {
    aktiveKonten = ['admin', 'mia'];
    db.query.mockResolvedValueOnce({ rows: [{ id: '3', username: 'vierte' }] });
    const res = await request(app()).post('/api/benutzer').send(NEU);
    expect(res.status).toBe(201);
  });

  test.each(['professional', 'enterprise'])(
    'POST: %s kennt keine Grenze, Konto 4 und 5 gehen durch',
    async tier => {
      jest.spyOn(licenseService, 'validateLicense').mockResolvedValue({
        valid: true,
        tier,
        features: licenseService.FEATURE_TIERS[tier],
      });
      aktiveKonten = ['admin', 'mia', 'tom', 'ute'];
      db.query.mockResolvedValue({ rows: [{ id: '5', username: 'vierte' }] });
      const res = await request(app()).post('/api/benutzer').send(NEU);
      expect(res.status).toBe(201);
    }
  );

  test('PUT /:id/aktiv: wieder zulassen belegt einen Platz und geht durch dieselbe Grenze', async () => {
    aktiveKonten = ['admin', 'mia', 'tom'];
    db.query.mockResolvedValueOnce({
      rows: [{ id: 4, username: 'ute', role: 'mitarbeiter', is_active: false }],
    });
    const res = await request(app()).put('/api/benutzer/4/aktiv').send({ aktiv: true });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/ute kommt nicht dazu/);
    expect(db.query.mock.calls.some(c => c[0].includes('UPDATE admin_users SET is_active'))).toBe(
      false
    );
  });

  test('PUT /:id/aktiv: stilllegen fragt die Grenze nicht, auch auf einem vollen Geraet', async () => {
    aktiveKonten = ['admin', 'mia', 'tom', 'ute'];
    db.query
      .mockResolvedValueOnce({
        rows: [{ id: 4, username: 'ute', role: 'mitarbeiter', is_active: true }],
      })
      .mockResolvedValueOnce({ rows: [{ id: 4, username: 'ute', is_active: false }] });
    const res = await request(app()).put('/api/benutzer/4/aktiv').send({ aktiv: false });
    expect(res.status).toBe(200);
  });

  // --- Der Schalter „Verwaltung" (M5) ----------------------------------------

  test('PUT /:id/verwaltung macht eine Person zum Administrator', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ role: 'mitarbeiter', is_active: true }] })
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', role: 'admin' }] });
    const res = await request(app()).put('/api/benutzer/2/verwaltung').send({ verwaltung: true });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('admin');
    expect(db.query.mock.calls[1][1]).toEqual([2, 'admin']);
    expect(auth.invalidateUserCache).toHaveBeenCalledWith(2);
  });

  test('PUT /:id/verwaltung: der letzte aktive Administrator behaelt das Recht, auch selbst', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ role: 'admin', is_active: true }] })
      .mockResolvedValueOnce({ rows: [{ n: 1 }] });
    const res = await request(app()).put('/api/benutzer/1/verwaltung').send({ verwaltung: false });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/letzte Administrator/);
    expect(db.query.mock.calls.some(c => c[0].includes('SET role'))).toBe(false);
  });

  test('PUT /:id/verwaltung nimmt das Recht, wenn ein zweiter Administrator bleibt', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ role: 'admin', is_active: true }] })
      .mockResolvedValueOnce({ rows: [{ n: 2 }] })
      .mockResolvedValueOnce({ rows: [{ id: 3, username: 'tom', role: 'mitarbeiter' }] });
    const res = await request(app()).put('/api/benutzer/3/verwaltung').send({ verwaltung: false });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('mitarbeiter');
  });

  test('PUT /:id/verwaltung eines unbekannten Benutzers ist 404', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app()).put('/api/benutzer/404/verwaltung').send({ verwaltung: true });
    expect(res.status).toBe(404);
  });

  test('PUT /:id/verwaltung verlangt einen Wahrheitswert', async () => {
    const res = await request(app()).put('/api/benutzer/2/verwaltung').send({ verwaltung: 'ja' });
    expect(res.status).toBe(400);
  });

  // --- Der Schalter „Entwickler" (Terminal, Karte terminal-im-frontend) ------

  test('PUT /:id/entwickler schaltet das Terminal fuer eine Person frei', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: '2', username: 'mia', entwickler: true }] });
    const res = await request(app()).put('/api/benutzer/2/entwickler').send({ entwickler: true });
    expect(res.status).toBe(200);
    expect(res.body.data.entwickler).toBe(true);
    expect(db.query.mock.calls[0][0]).toMatch(/SET entwickler = \$2/);
    expect(db.query.mock.calls[0][1]).toEqual([2, true]);
    expect(auth.invalidateUserCache).toHaveBeenCalledWith(2);
  });

  test('PUT /:id/entwickler gilt auch fuer das eigene Konto', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: '1', username: 'admin', entwickler: false }] });
    const res = await request(app()).put('/api/benutzer/1/entwickler').send({ entwickler: false });
    expect(res.status).toBe(200);
    expect(res.body.data.entwickler).toBe(false);
  });

  test('PUT /:id/entwickler eines unbekannten Benutzers ist 404', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app()).put('/api/benutzer/404/entwickler').send({ entwickler: true });
    expect(res.status).toBe(404);
  });

  test('PUT /:id/entwickler verlangt einen Wahrheitswert und sonst nichts', async () => {
    const a = await request(app()).put('/api/benutzer/2/entwickler').send({ entwickler: 'ja' });
    expect(a.status).toBe(400);
    const b = await request(app())
      .put('/api/benutzer/2/entwickler')
      .send({ entwickler: true, role: 'admin' });
    expect(b.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('PUT /:id/passwort ohne Angabe erzeugt ein Startpasswort und nennt es einmal', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: '2', username: 'mia' }] });
    db.transaction.mockImplementation(async cb =>
      cb({ query: jest.fn(async () => ({ rowCount: 1, rows: [] })) })
    );
    const res = await request(app()).put('/api/benutzer/2/passwort').send({});
    expect(res.status).toBe(200);
    expect(res.body.startpasswort).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
  });

  // --- Passwort setzen (C2) -------------------------------------------------

  test('PUT /:id/passwort setzt das Passwort und beendet die Sitzungen', async () => {
    const { blacklistAllUserTokens } = require('../../src/utils/jwt');
    // Nur EINE Abfrage vor der Transaktion: setzePasswort liest die Zeile, die
    // es ohnehin auf Existenz pruefen muss, und gibt sie zurueck.
    db.query.mockResolvedValueOnce({ rows: [{ id: '2', username: 'mia' }] });
    const calls = [];
    db.transaction.mockImplementation(async cb =>
      cb({
        query: jest.fn(async (sql, params) => {
          calls.push({ sql: sql.replace(/\s+/g, ' '), params });
          return { rowCount: 1, rows: [] };
        }),
      })
    );
    const res = await request(app())
      .put('/api/benutzer/2/passwort')
      .send({ password: 'Startpasswort1!' });
    expect(res.status).toBe(200);
    expect(calls.some(c => c.sql.includes('UPDATE admin_users SET password_hash'))).toBe(true);
    // Die Historie haelt fest, WER gesetzt hat: der Administrator, nicht der Betroffene.
    const historie = calls.find(c => c.sql.includes('INSERT INTO password_history'));
    expect(historie.params[0]).toBe(2);
    expect(historie.params[2]).toBe('admin');
    expect(blacklistAllUserTokens).toHaveBeenCalledWith('2');
    // Die Zeile wird einmal gelesen, nicht zweimal; dazu fallen die Sperren (J75).
    const texte = db.query.mock.calls.map(c => c[0]);
    expect(texte).toHaveLength(2);
    expect(texte[1]).toContain('DELETE FROM public.anmelde_sperren');
  });

  test('PUT /:id/passwort auf das eigene Konto ist 400', async () => {
    // Der Weg hier prueft das alte Passwort nicht und setzt die
    // Komplexitaetsregeln nicht durch; fuer das eigene Konto waere er damit
    // eine Abkuerzung an den eigenen Regeln vorbei.
    const res = await request(app())
      .put('/api/benutzer/1/passwort')
      .send({ password: 'Startpasswort1!' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Einstellungen → Sicherheit/);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('PUT /:id/passwort lehnt ein zu kurzes Passwort mit 400 ab', async () => {
    const res = await request(app()).put('/api/benutzer/2/passwort').send({ password: 'kurz' });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('PUT /:id/passwort meldet 404, wenn der Benutzer waehrenddessen verschwindet', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: '2', username: 'mia' }] });
    const calls = [];
    db.transaction.mockImplementation(async cb =>
      cb({
        query: jest.fn(async (sql, params) => {
          calls.push(sql.replace(/\s+/g, ' '));
          // Das UPDATE trifft niemanden mehr.
          return { rowCount: sql.includes('UPDATE admin_users') ? 0 : 1, rows: [] };
        }),
      })
    );
    const res = await request(app())
      .put('/api/benutzer/2/passwort')
      .send({ password: 'Startpasswort1!' });
    expect(res.status).toBe(404);
    // Die Historie darf dann auch nicht geschrieben werden.
    expect(calls.some(c => c.includes('INSERT INTO password_history'))).toBe(false);
  });

  test('PUT /:id/passwort eines unbekannten Benutzers ist 404', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app())
      .put('/api/benutzer/404/passwort')
      .send({ password: 'Startpasswort1!' });
    expect(res.status).toBe(404);
  });

  // --- Stilllegen und wieder zulassen (C2) ----------------------------------

  test('PUT /:id/aktiv legt einen Mitarbeiter still und beendet seine Sitzungen', async () => {
    const { blacklistAllUserTokens } = require('../../src/utils/jwt');
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', role: 'mitarbeiter' }] }) // holeBenutzer
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', is_active: false }] }); // UPDATE
    const res = await request(app()).put('/api/benutzer/2/aktiv').send({ aktiv: false });
    expect(res.status).toBe(200);
    expect(res.body.data.is_active).toBe(false);
    expect(db.query.mock.calls[1][0]).toContain('UPDATE admin_users SET is_active');
    expect(db.query.mock.calls[1][1]).toEqual([2, false]);
    expect(blacklistAllUserTokens).toHaveBeenCalledWith(2);
    // Ohne das bliebe er bis zu 60 s im Identitaets-Zwischenspeicher aktiv.
    expect(auth.invalidateUserCache).toHaveBeenCalledWith(2);
  });

  test('PUT /:id/aktiv laesst einen Stillgelegten wieder zu, ohne Sitzungen zu beenden', async () => {
    const { blacklistAllUserTokens } = require('../../src/utils/jwt');
    blacklistAllUserTokens.mockClear();
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', role: 'mitarbeiter' }] })
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', is_active: true }] });
    const res = await request(app()).put('/api/benutzer/2/aktiv').send({ aktiv: true });
    expect(res.status).toBe(200);
    expect(res.body.data.is_active).toBe(true);
    expect(blacklistAllUserTokens).not.toHaveBeenCalled();
  });

  test('PUT /:id/aktiv auf das eigene Konto ist 400', async () => {
    const res = await request(app()).put('/api/benutzer/1/aktiv').send({ aktiv: false });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('PUT /:id/aktiv darf sich nicht an der Zeichenkette aus der Datenbank vorbeimogeln', async () => {
    // `req.user.id` ist '1' (String, int8 aus pg), der Pfadparameter die Zahl 1.
    // Der Vergleich muss beides als dieselbe Person erkennen, sonst sperrt sich
    // ein Administrator selbst aus, sobald ein zweiter existiert.
    auth.__setUser({ id: '1', username: 'admin', role: 'admin' });
    const res = await request(app()).put('/api/benutzer/1/aktiv').send({ aktiv: false });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/eigene Konto/);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('PUT /:id/aktiv auf ein FREMDES Konto laeuft trotzdem durch', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', role: 'mitarbeiter' }] })
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', is_active: false }] });
    const res = await request(app()).put('/api/benutzer/2/aktiv').send({ aktiv: false });
    expect(res.status).toBe(200);
  });

  test('PUT /:id/aktiv legt den letzten aktiven Administrator nicht still', async () => {
    auth.__setUser({ id: '9', username: 'zweiter', role: 'admin' });
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1, username: 'admin', role: 'admin' }] }) // holeBenutzer
      .mockResolvedValueOnce({ rows: [{ n: 1 }] }); // istLetzterAktiverAdmin
    const res = await request(app()).put('/api/benutzer/1/aktiv').send({ aktiv: false });
    expect(res.status).toBe(400);
    expect(db.query.mock.calls.some(c => c[0].includes('UPDATE admin_users SET is_active'))).toBe(
      false
    );
  });

  test('PUT /:id/aktiv verlangt einen Wahrheitswert', async () => {
    const res = await request(app()).put('/api/benutzer/2/aktiv').send({ aktiv: 'nein' });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('DELETE des eigenen Kontos wird auf /gdpr/me verwiesen (400)', async () => {
    const res = await request(app()).delete('/api/benutzer/1');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/eigene Konto lässt sich hier nicht löschen/);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('DELETE loescht einen Mitarbeiter samt Daten', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 2, username: 'mia', role: 'mitarbeiter' }] }) // holeBenutzer
      .mockResolvedValueOnce({ rows: [{ n: 1 }] }); // adminCount
    const calls = [];
    db.transaction.mockImplementation(async cb =>
      cb({
        query: jest.fn(async (sql, params) => {
          calls.push({ sql: sql.replace(/\s+/g, ' '), params });
          return { rowCount: 1, rows: [] };
        }),
      })
    );
    const res = await request(app()).delete('/api/benutzer/2');
    expect(res.status).toBe(200);
    expect(res.body.deleted).toBe(true);
    expect(res.body.zugangBleibt).toBe(false);
    expect(calls.some(c => c.sql.includes('DELETE FROM admin_users') && c.params[0] === 2)).toBe(
      true
    );
    expect(calls.some(c => c.sql.includes('DELETE FROM api_keys'))).toBe(true);
    expect(calls.some(c => c.sql.includes('DELETE FROM public.app_members'))).toBe(true);
    expect(auth.invalidateUserCache).toHaveBeenCalledWith(2);
  });

  test('DELETE des letzten Admins laesst die Zugangs-Zeile stehen', async () => {
    auth.__setUser({ id: '9', username: 'zweiter', role: 'admin' });
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1, username: 'admin', role: 'admin' }] })
      .mockResolvedValueOnce({ rows: [{ n: 1 }] });
    const calls = [];
    db.transaction.mockImplementation(async cb =>
      cb({
        query: jest.fn(async sql => {
          calls.push(sql);
          return { rowCount: 1, rows: [] };
        }),
      })
    );
    const res = await request(app()).delete('/api/benutzer/1');
    expect(res.status).toBe(200);
    expect(res.body.zugangBleibt).toBe(true);
    expect(calls.some(s => s.includes('DELETE FROM admin_users'))).toBe(false);
  });

  test('DELETE eines unbekannten Benutzers ist 404', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app()).delete('/api/benutzer/404');
    expect(res.status).toBe(404);
  });
});
