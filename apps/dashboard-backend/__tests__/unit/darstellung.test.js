/**
 * /api/darstellung (Phase H1): die Darstellung der Oberflaeche, je Mensch.
 *
 * Ein Weg, und zwar der schreibende. Gelesen wird das Theme ueber
 * `GET /api/auth/session`, wo die Oberflaeche ohnehin fragt, wer angemeldet
 * ist; ein GET hier waere eine dritte Anfrage auf jedem Seitenaufbau.
 */
const express = require('express');
const request = require('supertest');

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

// requireAuth injiziert den Nutzer aus dem Test; requireRole ist der echte.
// `invalidateUserCache` wird mitgeschrieben: dass die Route den
// Zwischenspeicher raeumt, ist kein Beiwerk, sondern der Unterschied
// zwischen „umgestellt" und „umgestellt, sieht man aber eine Minute lang
// nicht" (`USER_CACHE_TTL`).
const mockCacheGeraeumt = jest.fn();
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
    invalidateUserCache: (...args) => mockCacheGeraeumt(...args),
    ROLLEN: echt.ROLLEN,
  };
});

const db = require('../../src/database');
const auth = require('../../src/middleware/auth');
const router = require('../../src/routes/darstellung');
const { errorHandler } = require('../../src/middleware/errorHandler');

// Die Kennung ist eine ZEICHENKETTE: `admin_users.id` ist BIGSERIAL, und
// `node-postgres` liefert `int8` als String.
const MITARBEITER = { id: '7', username: 'mia', role: 'mitarbeiter' };
const ADMIN = { id: '1', username: 'admin', role: 'admin' };

function app() {
  const a = express();
  a.use(express.json());
  a.use('/api/darstellung', router);
  a.use(errorHandler);
  return a;
}

beforeEach(() => {
  jest.clearAllMocks();
  auth.__setUser(MITARBEITER);
});

describe('PUT /api/darstellung', () => {
  it('setzt das Theme des Angemeldeten', async () => {
    db.query.mockResolvedValue({ rows: [{ theme: 'dark' }] });
    const res = await request(app()).put('/api/darstellung').send({ theme: 'dark' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ theme: 'dark' });
    // Geschrieben wird auf die Nummer aus der SITZUNG, nicht aus der Anfrage.
    expect(db.query.mock.calls[0][1]).toEqual(['7', 'dark', null, null]);
  });

  /**
   * Ohne das Raeumen laege die alte Zeile bis zu 60 s im Zwischenspeicher von
   * `requireAuth` -- und `GET /api/auth/session` liest das `theme` genau aus
   * ihr. Wer umstellt und die Seite neu laedt, saehe eine Minute lang wieder
   * das alte Theme.
   */
  it('raeumt die Zeile aus dem Zwischenspeicher von requireAuth', async () => {
    db.query.mockResolvedValue({ rows: [{ theme: 'dark' }] });
    await request(app()).put('/api/darstellung').send({ theme: 'dark' });
    expect(mockCacheGeraeumt).toHaveBeenCalledWith('7');
  });

  it('setzt die Sprache (J62) und weist eine unbekannte ab', async () => {
    db.query.mockResolvedValue({ rows: [{ theme: 'light', sprache: 'en' }] });
    const res = await request(app()).put('/api/darstellung').send({ sprache: 'en' });
    expect(res.status).toBe(200);
    expect(db.query.mock.calls[0][1]).toEqual(['7', null, null, 'en']);
    db.query.mockClear();
    const schlecht = await request(app()).put('/api/darstellung').send({ sprache: 'fr' });
    expect(schlecht.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('raeumt nichts, wenn gar nicht geschrieben wurde', async () => {
    await request(app()).put('/api/darstellung').send({ theme: 'schwarz' });
    expect(mockCacheGeraeumt).not.toHaveBeenCalled();
  });

  it('antwortet mit dem Wert, den die Datenbank bestaetigt hat', async () => {
    db.query.mockResolvedValue({ rows: [{ theme: 'light' }] });
    const res = await request(app()).put('/api/darstellung').send({ theme: 'light' });
    expect(res.body.data.theme).toBe('light');
  });

  /**
   * Ein unbekanntes Theme ist eine 400 aus dem Schema und keine 500 aus dem
   * CHECK der Spalte: der Aufrufer soll lesen koennen, was falsch war.
   */
  it('weist ein unbekanntes Theme mit 400 ab, ohne die Datenbank zu fragen', async () => {
    const res = await request(app()).put('/api/darstellung').send({ theme: 'schwarz' });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('nimmt „system" an (Migration 194)', async () => {
    db.query.mockResolvedValue({ rows: [{ theme: 'system' }] });
    const res = await request(app()).put('/api/darstellung').send({ theme: 'system' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ theme: 'system' });
  });

  it('weist einen leeren Rumpf mit 400 ab', async () => {
    const res = await request(app()).put('/api/darstellung').send({});
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  /**
   * `.strict()`: ein Feld, das niemand liest, waere eine stille Zusage. Wer
   * `benutzer_id` mitschickt, soll nicht glauben, sie sei angekommen.
   */
  it('weist ein zusaetzliches Feld mit 400 ab', async () => {
    const res = await request(app())
      .put('/api/darstellung')
      .send({ theme: 'dark', benutzer_id: 1 });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  /**
   * Administrator UND Mitarbeiter: wie jemand seinen Bildschirm sieht, ist
   * keine Verwaltungsfrage.
   */
  it('setzt „Transparenz reduzieren“ allein, das Theme bleibt (Migration 216)', async () => {
    db.query.mockResolvedValue({ rows: [{ theme: 'system', transparenz_reduziert: true }] });
    const res = await request(app())
      .put('/api/darstellung')
      .send({ transparenz_reduziert: true });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ theme: 'system', transparenz_reduziert: true });
    expect(db.query.mock.calls[0][1]).toEqual(['7', null, true, null]);
    expect(mockCacheGeraeumt).toHaveBeenCalledWith('7');
  });

  it('weist eine Transparenz, die kein Wahrheitswert ist, mit 400 ab', async () => {
    const res = await request(app()).put('/api/darstellung').send({ transparenz_reduziert: 'ja' });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('gilt auch fuer einen Administrator', async () => {
    auth.__setUser(ADMIN);
    db.query.mockResolvedValue({ rows: [{ theme: 'dark' }] });
    const res = await request(app()).put('/api/darstellung').send({ theme: 'dark' });
    expect(res.status).toBe(200);
    expect(db.query.mock.calls[0][1]).toEqual(['1', 'dark', null, null]);
  });
});

/**
 * Das Logo des Hauses (Migration 207): ohne Anmeldung, mit dem Medientyp aus
 * der Datenbank und `nosniff`; mit Stand in der Adresse darf der Browser es
 * lange behalten.
 */
describe('GET /api/darstellung/logo', () => {
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

  it('liefert das Bild ohne Anmeldung', async () => {
    auth.__setUser(null);
    db.query.mockResolvedValue({ rows: [{ company_logo: PNG, company_logo_typ: 'image/png' }] });
    const res = await request(app()).get('/api/darstellung/logo?stand=2026-10-04T20:00:00.000Z');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toMatch(/immutable/);
    expect(Buffer.from(res.body).equals(PNG)).toBe(true);
  });

  it('ohne Stand in der Adresse fragt der Browser jedes Mal nach', async () => {
    db.query.mockResolvedValue({ rows: [{ company_logo: PNG, company_logo_typ: 'image/png' }] });
    const res = await request(app()).get('/api/darstellung/logo');
    expect(res.headers['cache-control']).toBe('no-cache');
  });

  it('ohne Logo: 404', async () => {
    db.query.mockResolvedValue({ rows: [{ company_logo: null, company_logo_typ: null }] });
    const res = await request(app()).get('/api/darstellung/logo');
    expect(res.status).toBe(404);
  });
});
