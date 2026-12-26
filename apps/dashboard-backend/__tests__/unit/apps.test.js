describe('Die Flows einer App (Phase C6)', () => {
  /**
   * `holeApp` fragt die Zeile in `apps`, dann `app_staende`, dann (fuer jeden
   * vorhandenen Stand) weiter, zuletzt `app_schaltungen`. Fuer diese Tests genuegt eine App ohne Staende:
   * gemessen wird die Flow-Liste, nicht der Container.
   */
  function appOhneStaende() {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 'urlaub', name: 'Urlaub' }] }) // apps
      .mockResolvedValueOnce({ rows: [] }) // app_staende
      .mockResolvedValueOnce({ rows: [] }); // app_schaltungen (M5)
  }

  test('GET /:id/flows nennt beide Staende', async () => {
    auth.__setUser(ADMIN);
    appOhneStaende();
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            name: 'bericht',
            version: '1.0.0',
            definition: { beschreibung: 'B', modell: 'aus-dem-paket', argumente: [] },
            registriert_am: '2026-08-27T12:00:00Z',
          },
        ],
      }) // app_flows test
      .mockResolvedValueOnce({ rows: [] }) // flow_settings
      .mockResolvedValueOnce({ rows: [] }) // app_flows live
      .mockResolvedValueOnce({ rows: [] }); // flow_settings

    const res = await request(verwaltung()).get('/api/apps/urlaub/flows');

    expect(res.status).toBe(200);
    expect(res.body.data.test[0].name).toBe('bericht');
    expect(res.body.data.test[0].modell).toBe('aus-dem-paket');
    expect(res.body.data.test[0].modell_ueberschrieben).toBe(false);
    expect(res.body.data.live).toEqual([]);
    // Der Prompt ist der Auftrag des Partners an das Modell und geht den
    // Aufrufer nichts an.
    expect(JSON.stringify(res.body)).not.toContain('systemPrompt');
  });

  test('die Ueberschreibung des Admins gewinnt und ist als solche erkennbar', async () => {
    auth.__setUser(ADMIN);
    appOhneStaende();
    db.query
      .mockResolvedValueOnce({
        rows: [{ name: 'bericht', version: '1.0.0', definition: { modell: 'aus-dem-paket' } }],
      })
      .mockResolvedValueOnce({ rows: [{ flow_name: 'bericht', modell: 'vom-admin' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(verwaltung()).get('/api/apps/urlaub/flows');

    expect(res.body.data.test[0].modell).toBe('vom-admin');
    expect(res.body.data.test[0].modell_ueberschrieben).toBe(true);
  });

  test('eine App, die es nicht gibt, ist 404 und keine leere Liste', async () => {
    // Der Unterschied zwischen „diese App hat keine Flows" und „diese App gibt
    // es nicht". Wer sie verwechselt, sucht den Fehler an der falschen Stelle.
    auth.__setUser(ADMIN);
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(verwaltung()).get('/api/apps/gibtsnicht/flows');
    expect(res.status).toBe(404);
  });

  test('PUT setzt das Modell, ohne `stand` und ohne die Flow-Datei anzufassen', async () => {
    auth.__setUser(ADMIN);
    appOhneStaende();
    db.query
      .mockResolvedValueOnce({ rows: [{ name: 'bericht', version: '1.0.0', definition: {} }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ app_id: 'urlaub', flow_name: 'bericht', modell: 'm' }] });

    const res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/modell')
      .send({ modell: 'm' });

    expect(res.status).toBe(200);
    expect(res.body.data.modell).toBe('m');
    const geschrieben = db.query.mock.calls.at(-1);
    expect(geschrieben[0]).toMatch(/INSERT INTO public\.flow_settings/);
    expect(geschrieben[0]).not.toMatch(/\bstand\b/);
  });

  test('PUT auf einen Flow, den die App nicht hat: 404', async () => {
    auth.__setUser(ADMIN);
    appOhneStaende();
    db.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/gibtsnicht/modell')
      .send({ modell: 'm' });

    expect(res.status).toBe(404);
  });

  test('PUT …/aktiv schaltet einen Flow aus, ohne `stand` und mit `false` in der Zeile (M5)', async () => {
    auth.__setUser(ADMIN);
    appOhneStaende();
    db.query
      .mockResolvedValueOnce({ rows: [{ name: 'bericht', version: '1.0.0', definition: {} }] })
      .mockResolvedValueOnce({ rows: [] }) // flow_settings test
      .mockResolvedValueOnce({ rows: [] }) // app_flows live
      .mockResolvedValueOnce({ rows: [] }) // flow_settings live
      .mockResolvedValueOnce({ rows: [] }) // vorher (istAktiv)
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }); // setzeAktiv

    const res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/aktiv')
      .send({ aktiv: false });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ app_id: 'urlaub', flow_name: 'bericht', aktiv: false });
    const geschrieben = db.query.mock.calls.at(-1);
    expect(geschrieben[0]).toMatch(/INSERT INTO public\.flow_settings[\s\S]*aktiv = false/);
    expect(geschrieben[0]).not.toMatch(/\bstand\b/);
  });

  test('PUT …/zeitplan pausiert den Zeitplan, nicht den Flow (M5)', async () => {
    auth.__setUser(ADMIN);
    appOhneStaende();
    const mitZeitplan = {
      rows: [
        {
          name: 'bericht',
          version: '1.0.0',
          definition: { ausloeser: [{ typ: 'zeitplan', zeitplan: '0 6 * * 1-5' }] },
        },
      ],
    };
    // Nach dem Text der Abfrage antworten, nicht nach der Reihenfolge: die
    // Route fragt beide Staende zugleich und danach den Livestand noch einmal.
    db.query.mockImplementation(async sql => {
      if (/FROM public\.app_flows/.test(sql)) {
        return mitZeitplan;
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/zeitplan')
      .send({ pausiert: true });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ app_id: 'urlaub', flow_name: 'bericht' });
    const geschrieben = db.query.mock.calls.find(([sql]) =>
      /INSERT INTO public\.flow_settings[\s\S]*zeitplan_pausiert = true/.test(sql)
    );
    expect(geschrieben).toBeDefined();
    // Der Schalter `aktiv` bleibt, wie er ist.
    expect(geschrieben[0]).not.toMatch(/aktiv = false/);
    expect(geschrieben[0]).not.toMatch(/\bstand\b/);
  });

  test('PUT …/zeitplan: ohne Wahrheitswert 400, ohne Zeitplan im Kopf 400, fremder Flow 404', async () => {
    auth.__setUser(ADMIN);
    let res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/zeitplan')
      .send({ pausiert: 'ja' });
    expect(res.status).toBe(400);

    appOhneStaende();
    const ohne = { rows: [{ name: 'bericht', version: '1.0.0', definition: {} }] };
    db.query
      .mockResolvedValueOnce(ohne)
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/zeitplan')
      .send({ pausiert: true });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/keinen Zeitplan/);

    appOhneStaende();
    db.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/gibtsnicht/zeitplan')
      .send({ pausiert: true });
    expect(res.status).toBe(404);
  });

  test('PUT …/aktiv ohne Wahrheitswert ist 400, auf einen fremden Flow 404', async () => {
    auth.__setUser(ADMIN);
    let res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/aktiv')
      .send({ aktiv: 'ja' });
    expect(res.status).toBe(400);

    appOhneStaende();
    db.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/gibtsnicht/aktiv')
      .send({ aktiv: false });
    expect(res.status).toBe(404);
  });

  test('`modell: null` nimmt zurueck, ein fehlendes Feld ist ein 400', async () => {
    // „Das Feld fehlt" und „setz es auf nichts" muessen sich unterscheiden
    // lassen, sonst gaebe es keinen Weg zurueck.
    auth.__setUser(ADMIN);
    const res = await request(verwaltung()).put('/api/apps/urlaub/flows/bericht/modell').send({});
    expect(res.status).toBe(400);
  });
});

/**
 * Die Ansicht einer App fuer den Administrator (Phase D4).
 *
 * Vier neue Wege, und jeder beantwortet eine Frage, die vor D4 nur mit `curl`
 * und Datenbank-Zugriff zu beantworten war: was tut dieser Flow (Definition),
 * was hat die App getan (Laeufe), was ging in einem Lauf vor (Schritte samt
 * Gedankengang), und: schalte den Teststand live.
 */
describe('Die App-Ansicht des Administrators (Phase D4)', () => {
  /**
   * Die eine Zeile, mit der die Routen dieser Phase pruefen, ob die Kennung in
   * der Adresse ueberhaupt eine App meint (`appStore.pruefeVorhanden`).
   */
  function appGibtEs() {
    db.query.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
  }

  test('GET /:id/flows/:name liefert die Datei samt Prompt', async () => {
    // Der Prompt steht NICHT in der Liste (siehe C6) und hier schon: die Frage
    // lautet „was tut dieser Flow", und ohne den Auftrag an das Modell ist sie
    // nicht zu beantworten.
    appGibtEs();
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            name: 'bericht',
            version: '1.0.0',
            definition: {
              beschreibung: 'B',
              modell: 'aus-dem-paket',
              systemPrompt: 'Schreibe den Bericht.',
              werkzeuge: ['freigabe_anfordern'],
            },
            registriert_am: '2026-08-27T12:00:00Z',
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }); // flow_settings

    const res = await request(verwaltung()).get('/api/apps/urlaub/flows/bericht?stand=test');

    expect(res.status).toBe(200);
    expect(res.body.data.prompt).toBe('Schreibe den Bericht.');
    expect(res.body.data.stand).toBe('test');
    expect(res.body.data.paket_modell).toBe('aus-dem-paket');
    expect(res.body.data.extern).toBeNull();
    // `systemPrompt` heisst nach aussen `prompt` -- wie bei den Flows der
    // Plattform. Zwei Namen fuer dasselbe Feld waeren zwei Vertraege.
    expect(JSON.stringify(res.body)).not.toContain('systemPrompt');
  });

  test('ein Flow, den der Stand nicht hat, ist 404', async () => {
    appGibtEs();
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(verwaltung()).get('/api/apps/urlaub/flows/gibtsnicht');
    expect(res.status).toBe(404);
  });

  test('eine App, die es nicht gibt, ist 404 mit der richtigen Begruendung', async () => {
    // Sonst hiesse die Antwort „dieser Stand hat den Flow nicht", und wer sie
    // liest, sucht an der falschen Stelle.
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(verwaltung()).get('/api/apps/gibtsnicht/flows/bericht');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/gibt es am Gerät nicht/);
  });

  test('ein Lauf einer ANDEREN App ist 404 und nicht 403', async () => {
    // Wer nicht darf, erfaehrt nicht, was es gibt -- derselbe Schnitt wie
    // ueberall am Geraet.
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(verwaltung()).get('/api/apps/urlaub/laeufe/9');
    expect(res.status).toBe(404);
  });

  test('POST /:id/schalten nimmt die Version aus dem Teststand', async () => {
    // Der Schalter geht durch `spieleEin` und nicht an ihm vorbei -- sonst
    // stuende im Livestand eine Version, deren Container noch die alte faehrt.
    // Deshalb liest er das Manifest von der Platte (`1.0.0` liegt dort).
    // Zweimal `staendeVon`: `liveSchalten` fragt zuerst (ohne Server-Teil
    // gibt es nichts zu sichern) und reicht dann an `appStore.schalte` weiter.
    db.query.mockResolvedValueOnce({ rows: [{ stand: 'test', version: '1.0.0' }] }); // staendeVon
    db.query.mockResolvedValueOnce({ rows: [{ stand: 'test', version: '1.0.0' }] }); // staendeVon
    einspielenAntworten('live');

    const res = await request(verwaltung())
      .post('/api/apps/urlaub/schalten')
      .send({ ziel: 'live' });

    expect(res.status).toBe(200);
    expect(res.body.data.stand).toBe('live');
    expect(res.body.data.version).toBe('1.0.0');
  });

  test('live schalten ohne Teststand ist 409 und keine stille Nullnummer', async () => {
    db.query.mockResolvedValueOnce({ rows: [] }); // staendeVon (liveSchalten): nichts da
    db.query.mockResolvedValueOnce({ rows: [] }); // staendeVon (schalte): nichts da
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/schalten')
      .send({ ziel: 'live' });
    expect(res.status).toBe(409);
  });

  test('ein Mitarbeiter ohne Kennzeichen Entwickler schaltet nicht (403, J44)', async () => {
    auth.__setUser(MITARBEITER);
    db.query.mockResolvedValueOnce({ rows: [{ entwickler: false }] });
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/schalten')
      .send({ ziel: 'live' });
    expect(res.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toMatch(/entwickler/);
  });

  test('ein Entwickler ohne Admin-Rolle schaltet über denselben Weg (J44)', async () => {
    auth.__setUser(MITARBEITER);
    db.query.mockResolvedValueOnce({ rows: [{ entwickler: true }] }); // Kennzeichen
    db.query.mockResolvedValueOnce({ rows: [{ stand: 'test', version: '1.0.0' }] }); // staendeVon
    db.query.mockResolvedValueOnce({ rows: [{ stand: 'test', version: '1.0.0' }] }); // staendeVon
    einspielenAntworten('live');

    const res = await request(verwaltung())
      .post('/api/apps/urlaub/schalten')
      .send({ ziel: 'live' });

    expect(res.status).toBe(200);
    expect(res.body.data.stand).toBe('live');
  });

  test('ein anderes Ziel als live/zurueck ist ein 400', async () => {
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/schalten')
      .send({ ziel: 'irgendwohin' });
    expect(res.status).toBe(400);
  });
});

/**
 * Das externe Modell eines Flows (Phase D4).
 *
 * Die Zusage, die hier gehalten wird, ist eine einzige und die wichtigste: der
 * Schluessel geht hinein und kommt nie wieder heraus -- nicht in der Antwort,
 * nicht im Protokoll, nicht in einer Fehlermeldung.
 */
describe('Ein Flow rechnet extern (Phase D4)', () => {
  const { logSecurityEvent } = require('../../src/utils/auditLog');

  function flowGibtEs() {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 'urlaub', name: 'Urlaub' }] }) // apps
      .mockResolvedValueOnce({ rows: [] }) // app_staende
      .mockResolvedValueOnce({ rows: [] }) // app_schaltungen (M5)
      .mockResolvedValueOnce({ rows: [{ name: 'bericht', version: '1.0.0', definition: {} }] })
      .mockResolvedValueOnce({ rows: [] }) // flow_settings (test)
      .mockResolvedValueOnce({ rows: [] }) // app_flows live
      .mockResolvedValueOnce({ rows: [] }); // flow_settings (live)
  }

  test('der Schluessel steht weder in der Antwort noch im Protokoll', async () => {
    logSecurityEvent.mockClear();
    flowGibtEs();
    db.query.mockResolvedValueOnce({
      rows: [
        {
          app_id: 'urlaub',
          flow_name: 'bericht',
          modell: null,
          extern_anbieter: 'OpenAI',
          extern_modell: 'gpt-4o',
          extern_basis_url: 'https://api.openai.com/v1',
          extern_endet_auf: 'ffff',
        },
      ],
    });

    const res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/modell')
      .send({
        extern: {
          anbieter: 'OpenAI',
          modell: 'gpt-4o',
          basis_url: 'https://api.openai.com/v1',
          schluessel: 'sk-geheim-ffff',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.data.extern_endet_auf).toBe('ffff');
    expect(JSON.stringify(res.body)).not.toContain('sk-geheim');
    expect(JSON.stringify(logSecurityEvent.mock.calls)).not.toContain('sk-geheim');

    // Verschluesselt in der Spalte, nicht im Klartext.
    const [, werte] = db.query.mock.calls.at(-1);
    expect(werte.some(w => Buffer.isBuffer(w))).toBe(true);
    expect(werte).not.toContain('sk-geheim-ffff');
  });

  test('ein externes Modell ohne Adresse ist ein 400', async () => {
    const res = await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/modell')
      .send({ extern: { anbieter: 'OpenAI', modell: 'gpt-4o' } });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('lokal und extern zugleich gibt es nicht: das Setzen raeumt das andere', async () => {
    flowGibtEs();
    db.query.mockResolvedValueOnce({ rows: [{ app_id: 'urlaub', flow_name: 'bericht' }] });

    await request(verwaltung())
      .put('/api/apps/urlaub/flows/bericht/modell')
      .send({ modell: 'gemma4:e4b' });

    const sql = db.query.mock.calls.at(-1)[0];
    expect(sql).toMatch(/extern_anbieter = NULL/);
    expect(sql).toMatch(/extern_schluessel = NULL/);
  });
});

/**
 * /api/apps und die Auslieferung unter /apps/<id>/ (Phasen C3 und C4).
 *
 * Drei Dinge werden hier gehalten, die leicht auseinanderlaufen: dass jede
 * Verwaltungsroute dem Mitarbeiter 403 gibt (ausser seiner eigenen Liste), dass
 * die Auslieferung eine Anfrage an `/api/` NICHT mit der Startseite beantwortet,
 * und dass vor jeder Seite und jedem Aufruf die Freigabe steht (C4).
 */
const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

const APPS_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arasul-apps-route-'));
process.env.APPS_DIR = APPS_DIR;

// `transaction` reicht einen Client durch, der auf denselben Spion zeigt: so
// bleibt `db.query.mock.calls` die eine Stelle, an der die Abfragen stehen --
// egal ob sie in einer Transaktion liefen (`appFlows.registriere`).
jest.mock('../../src/database', () => {
  const query = jest.fn();
  return { query, transaction: jest.fn(cb => cb({ query })) };
});
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));
jest.mock('../../src/utils/auditLog', () => ({ logSecurityEvent: jest.fn() }));
jest.mock('../../src/services/app/licenseService', () => ({
  checkLimit: jest.fn().mockResolvedValue({ allowed: true, limit: -1, current: 0 }),
  istNurLesen: jest.fn().mockResolvedValue(false),
  grenzeInWorten: jest.fn(async (zahl, was) => `Das Abo dieses Geräts trägt ${zahl} ${was}`),
  PREIS_SEITE: 'https://www.arasul.de/preis',
}));
// Die Datenbank je App (H7) legt im Cluster an und fragt `pg_database`. Das
// hat mit den Wegen dieser Datei nichts zu tun -- gemessen wird hier, dass
// ihre Adresse in die Umgebung des Containers kommt, nicht wie sie entsteht.
// `services/app/__tests__` misst das Anlegen selbst.
jest.mock('../../src/services/app/appDatenbank', () => ({
  sorgeFuer: jest.fn(async ({ appId, stand }) => ({
    datenbank: `arasul_app_${appId}_${stand}`,
    rolle: `arasul_app_${appId}_${stand}`,
    url: `postgresql://arasul_app_${appId}_${stand}:wort@postgres-db:5432/arasul_app_${appId}_${stand}`,
  })),
  umgebungFuer: jest.fn(z => (z ? { ARASUL_DB_URL: z.url } : {})),
  fehlt: jest.fn(async () => false),
  entferne: jest.fn(async () => []),
}));
jest.mock('../../src/services/core/docker', () => ({
  docker: {
    getContainer: jest.fn(() => ({
      inspect: jest.fn().mockResolvedValue({
        State: { Running: true, Status: 'running', StartedAt: '2026-08-27T09:00:00Z' },
        Config: { Image: 'urlaub:1.0.0' },
      }),
      logs: jest.fn().mockResolvedValue(Buffer.from('zeile eins\n')),
      remove: jest.fn().mockResolvedValue(undefined),
    })),
    getImage: jest.fn(() => ({ inspect: jest.fn().mockResolvedValue({}) })),
    createContainer: jest.fn().mockResolvedValue({ start: jest.fn().mockResolvedValue(undefined) }),
    listContainers: jest.fn().mockResolvedValue([]),
  },
}));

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
    // Die Auslieferung unter `/apps/<id>/` benutzt `optionalAuth`: ohne
    // Sitzung soll dort kein fertiges 401 herausfallen, sondern die
    // Entscheidung zwischen Umzug (Seite) und 401 (Schnittstelle).
    optionalAuth: (req, res, next) => {
      if (mockUser) {
        req.user = mockUser;
      }
      next();
    },
    requireRole: echt.requireRole,
    ROLLEN: echt.ROLLEN,
    invalidateUserCache: jest.fn(),
  };
});

const db = require('../../src/database');
const { docker } = require('../../src/services/core/docker');
const auth = require('../../src/middleware/auth');
const licenseService = require('../../src/services/app/licenseService');
const { errorHandler } = require('../../src/middleware/errorHandler');

const ADMIN = { id: '1', username: 'admin', role: 'admin' };
const MITARBEITER = { id: '2', username: 'mia', role: 'mitarbeiter' };

const MANIFEST = {
  schema: 1,
  id: 'urlaub',
  name: 'Urlaubsantrag',
  version: '1.0.0',
  frontend: { verzeichnis: 'frontend' },
  backend: { image: 'urlaub:1.0.0', umgebung: { ARASUL_APP_NAME: 'Urlaub' } },
  ports: { backend: 8080 },
  ressourcen: { speicher: '512m', cpus: 1 },
  modelle: [],
};

function verwaltung() {
  const a = express();
  a.use(express.json());
  a.use('/api/apps', require('../../src/routes/store/apps'));
  a.use(errorHandler);
  return a;
}

function auslieferung() {
  const a = express();
  a.use('/apps', require('../../src/routes/appAusliefern'));
  a.use(errorHandler);
  return a;
}

beforeAll(() => {
  const ordner = path.join(APPS_DIR, 'urlaub', '1.0.0', 'frontend');
  fs.mkdirSync(ordner, { recursive: true });
  fs.writeFileSync(path.join(ordner, 'index.html'), '<!doctype html><title>Urlaub</title>');
  fs.writeFileSync(path.join(ordner, 'app.js'), '// nichts');
  fs.mkdirSync(path.join(APPS_DIR, 'urlaub', '1.0.0'), { recursive: true });
  fs.writeFileSync(path.join(APPS_DIR, 'urlaub', '1.0.0', 'app.json'), JSON.stringify(MANIFEST));
});
afterAll(() => fs.rmSync(APPS_DIR, { recursive: true, force: true }));

beforeEach(() => {
  db.query.mockReset();
  // `mockReset` und nicht `mockClear`: ein `mockRejectedValueOnce`, das der
  // vorige Test nicht verbraucht hat (weil er schon vorher scheiterte), stuende
  // sonst als erste Antwort im naechsten -- und der waere rot an einer Stelle,
  // die mit ihm nichts zu tun hat.
  docker.createContainer.mockReset();
  docker.createContainer.mockResolvedValue({ start: jest.fn().mockResolvedValue(undefined) });
  licenseService.checkLimit.mockClear();
  licenseService.checkLimit.mockResolvedValue({ allowed: true, limit: -1, current: 0 });
  auth.__setUser(ADMIN);
});

describe('/api/apps: wer darf was', () => {
  test.each([
    ['get', '/api/apps'],
    ['get', '/api/apps/urlaub'],
    ['post', '/api/apps/urlaub/einspielen'],
    ['delete', '/api/apps/urlaub'],
    ['get', '/api/apps/urlaub/logs'],
    ['get', '/api/apps/urlaub/flows'],
    ['get', '/api/apps/urlaub/flows/bericht'],
    ['put', '/api/apps/urlaub/flows/bericht/modell'],
  ])('%s %s: Mitarbeiter bekommt 403', async (verb, pfad) => {
    auth.__setUser(MITARBEITER);
    const res = await request(verwaltung())[verb](pfad).send({ version: '1.0.0' });
    expect(res.status).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('GET /api/apps/meine darf auch der Mitarbeiter', async () => {
    auth.__setUser(MITARBEITER);
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(verwaltung()).get('/api/apps/meine');
    expect(res.status).toBe(200);
  });

  test('/meine steht vor /:id und wird nicht als App-Kennung gelesen', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(verwaltung()).get('/api/apps/meine');
    expect(res.status).toBe(200);
    expect(db.query.mock.calls[0][0]).toContain('app_members');
  });
});

describe('/api/apps/meine', () => {
  test('nennt nur Apps, von denen etwas laeuft', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 'urlaub',
          name: 'Urlaub',
          beschreibung: null,
          freigegeben_bis: 'live',
          live_version: '1.0.0',
          test_version: null,
        },
        {
          id: 'leer',
          name: 'Leer',
          beschreibung: null,
          freigegeben_bis: 'live',
          live_version: null,
          test_version: null,
        },
      ],
    });
    const res = await request(verwaltung()).get('/api/apps/meine');
    expect(res.body.data.map(a => a.id)).toEqual(['urlaub']);
    expect(res.body.data[0].live.pfad).toBe('/apps/urlaub/');
  });

  test('ein Tester sieht den Teststand dazu, ein Nutzer nicht', async () => {
    const zeile = {
      id: 'urlaub',
      name: 'Urlaub',
      beschreibung: null,
      live_version: '1.0.0',
      test_version: '1.1.0',
    };
    db.query.mockResolvedValueOnce({ rows: [{ ...zeile, freigegeben_bis: 'test' }] });
    const tester = await request(verwaltung()).get('/api/apps/meine');
    expect(tester.body.data[0].test.pfad).toBe('/apps/urlaub/test/');

    db.query.mockResolvedValueOnce({ rows: [{ ...zeile, freigegeben_bis: 'live' }] });
    const nutzer = await request(verwaltung()).get('/api/apps/meine');
    expect(nutzer.body.data[0].test).toBeNull();
  });

  test('das Symbol aus dem Manifest geht mit, ohne Symbol ist es null', async () => {
    const zeile = {
      id: 'urlaub',
      name: 'Urlaub',
      beschreibung: null,
      freigegeben_bis: 'live',
      live_version: '1.0.0',
      test_version: null,
    };
    db.query.mockResolvedValueOnce({
      rows: [
        { ...zeile, live_manifest: { symbol: 'file-text' } },
        { ...zeile, id: 'zwei' },
      ],
    });
    const res = await request(verwaltung()).get('/api/apps/meine');
    expect(res.body.data[0].symbol).toBe('file-text');
    expect(res.body.data[1].symbol).toBeNull();
  });

  test('das Symbol des Admins gilt, bis die App eines mitbringt (J51)', async () => {
    const zeile = {
      id: 'urlaub',
      name: 'Urlaub',
      beschreibung: null,
      freigegeben_bis: 'live',
      live_version: '1.0.0',
      test_version: null,
      symbol_ersatz: 'plane',
    };
    db.query.mockResolvedValueOnce({
      rows: [
        { ...zeile, live_manifest: { symbol: 'file-text' } },
        { ...zeile, id: 'zwei', live_manifest: {} },
      ],
    });
    const res = await request(verwaltung()).get('/api/apps/meine');
    expect(res.body.data[0].symbol).toBe('file-text');
    expect(res.body.data[1].symbol).toBe('plane');
  });
});

describe('Das Symbol, das der Admin einer App gibt (J51)', () => {
  const { logSecurityEvent } = require('../../src/utils/auditLog');

  test('der Admin setzt es; es steht im Protokoll mit vorher und nachher', async () => {
    auth.__setUser(ADMIN);
    logSecurityEvent.mockClear();
    db.query.mockResolvedValueOnce({
      rows: [{ id: 'urlaub', symbol_ersatz: 'plane', vorher: null }],
    });
    const res = await request(verwaltung())
      .put('/api/apps/urlaub/symbol')
      .send({ symbol: 'plane' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ app_id: 'urlaub', symbol_ersatz: 'plane' });
    expect(db.query.mock.calls[0][1]).toEqual(['urlaub', 'plane']);
    expect(logSecurityEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'app_symbol_gesetzt',
        details: { app_id: 'urlaub', vorher: null, nachher: 'plane' },
      })
    );
  });

  test('null nimmt es zurück, eine falsche Form 400, ein Mitarbeiter 403, eine fremde App 404', async () => {
    auth.__setUser(ADMIN);
    db.query.mockResolvedValueOnce({
      rows: [{ id: 'urlaub', symbol_ersatz: null, vorher: 'plane' }],
    });
    const weg = await request(verwaltung()).put('/api/apps/urlaub/symbol').send({ symbol: null });
    expect(weg.status).toBe(200);
    expect(weg.body.data.symbol_ersatz).toBeNull();

    db.query.mockClear();
    const falsch = await request(verwaltung())
      .put('/api/apps/urlaub/symbol')
      .send({ symbol: 'Kein Name!' });
    expect(falsch.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();

    auth.__setUser(MITARBEITER);
    const verboten = await request(verwaltung())
      .put('/api/apps/urlaub/symbol')
      .send({ symbol: 'plane' });
    expect(verboten.status).toBe(403);

    auth.__setUser(ADMIN);
    db.query.mockResolvedValueOnce({ rows: [] });
    const fremd = await request(verwaltung())
      .put('/api/apps/gibtsnicht/symbol')
      .send({ symbol: 'plane' });
    expect(fremd.status).toBe(404);
  });
});

describe('/api/apps/reihenfolge', () => {
  test('GET liefert die gespeicherte Liste, steht vor /:id', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ app_reihenfolge: ['b:live', 'a:live'] }] });
    const res = await request(verwaltung()).get('/api/apps/reihenfolge');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(['b:live', 'a:live']);
  });

  test('PUT speichert die Liste je Person', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ app_reihenfolge: ['b:live', 'a:test'] }] });
    const res = await request(verwaltung())
      .put('/api/apps/reihenfolge')
      .send({ reihenfolge: ['b:live', 'a:test'] });
    expect(res.status).toBe(200);
    expect(db.query.mock.calls.at(-1)[1][1]).toBe('["b:live","a:test"]');
  });

  test.each([[['x']], [['a:live', 'a:live']], [['../x:live']]])(
    'PUT weist %j mit 400 ab',
    async reihenfolge => {
      const res = await request(verwaltung()).put('/api/apps/reihenfolge').send({ reihenfolge });
      expect(res.status).toBe(400);
    }
  );
});

/**
 * Die Abfragen eines erfolgreichen Einspielens, in ihrer Reihenfolge:
 *   1. gibt es die App schon (`istNeueApp`)
 *   1a. NUR bei einer NEUEN App: welche anderen Apps stehen am Geraet
 *       (Lizenzgrenze, 30.08.2026 -- unabhaengig vom Stand)
 *   2. die Zeile in `apps` -- seit C4 VOR dem Container, weil der Schluessel
 *      als Fremdschluessel an ihr haengt
 *   3. der alte Schluessel dieses Standes weg
 *   4. der neue Schluessel
 *   5. der Stand
 *
 * `bekannt` ist die Vorgabe: die Beispiel-App dieser Datei gibt es schon, also
 * faellt die Lizenzabfrage weg. `einspielenAntworten(stand, { neu: true })`
 * setzt den anderen Fall.
 */
function einspielenAntworten(stand = 'test', { neu = false } = {}) {
  db.query.mockResolvedValueOnce({ rows: neu ? [] : [{ '?column?': 1 }] });
  if (neu) {
    db.query.mockResolvedValueOnce({ rows: [] }); // keine andere App am Geraet
  }
  db.query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rowCount: 0 })
    .mockResolvedValueOnce({ rows: [{ id: 7 }] })
    .mockResolvedValueOnce({
      rows: [{ app_id: 'urlaub', stand, version: '1.0.0', eingespielt_am: 'jetzt' }],
    });
}

describe('POST /api/apps/:id/einspielen', () => {
  test('spielt eine Version ein und antwortet 201', async () => {
    einspielenAntworten();
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/einspielen')
      .send({ version: '1.0.0' });
    expect(res.status).toBe(201);
    // Ohne Angabe geht es in den TESTSTAND. Live schaltet ein Mensch.
    expect(res.body.data.stand).toBe('test');
  });

  test('setzt einen frischen Schluessel in die Umgebung des Containers (C4)', async () => {
    einspielenAntworten();
    await request(verwaltung()).post('/api/apps/urlaub/einspielen').send({ version: '1.0.0' });

    // Der alte Schluessel dieses Standes faellt, bevor der neue entsteht:
    // der eindeutige Index aus 171 laesst nur einen zu.
    const geloescht = db.query.mock.calls.find(([sql]) =>
      sql.includes('DELETE FROM public.api_keys')
    );
    expect(geloescht[1]).toEqual(['urlaub', 'test']);

    const angelegt = db.query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO public.api_keys')
    );
    expect(angelegt[1].slice(-2)).toEqual(['urlaub', 'test']);

    const { Env } = docker.createContainer.mock.calls.at(-1)[0];
    expect(Env).toContain('ARASUL_API_URL=http://dashboard-backend:3001/api/v1/external');
    const schluessel = Env.find(z => z.startsWith('ARASUL_API_SCHLUESSEL='));
    expect(schluessel).toMatch(/^ARASUL_API_SCHLUESSEL=aras_[0-9a-f]{32}$/);
    // Was im Manifest steht, bleibt daneben stehen.
    expect(Env).toContain('ARASUL_APP_NAME=Urlaub');
  });

  test('kommt der Container nicht hoch, bleibt keine neue App stehen', async () => {
    // Sonst belegte eine leere Zeile dauerhaft einen Platz der Lizenzgrenze.
    docker.createContainer.mockRejectedValueOnce(new Error('kein Image'));
    db.query
      .mockResolvedValueOnce({ rows: [] }) // die App gibt es noch nicht
      .mockResolvedValueOnce({ rows: [] }) // Lizenzgrenze: keine andere App
      .mockResolvedValueOnce({ rows: [] }) // apps upsert
      .mockResolvedValueOnce({ rowCount: 0 }) // alter Schluessel weg
      .mockResolvedValueOnce({ rows: [{ id: 7 }] }) // neuer Schluessel
      .mockResolvedValueOnce({ rows: [] }); // DELETE FROM apps
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/einspielen')
      .send({ version: '1.0.0' });
    expect(res.status).toBe(500);
    const aufgeraeumt = db.query.mock.calls.find(([sql]) =>
      sql.includes('DELETE FROM public.apps')
    );
    expect(aufgeraeumt[1]).toEqual(['urlaub']);
  });

  test('eine Version, die nicht auf der Platte liegt, ist 404', async () => {
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/einspielen')
      .send({ version: '9.9.9' });
    expect(res.status).toBe(404);
  });

  test('eine Version in unmoeglicher Form ist 400, bevor irgendetwas passiert', async () => {
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/einspielen')
      .send({ version: '../../etc' });
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('bei vollem Kontingent kommt eine NEUE App nicht auf das Geraet', async () => {
    // Der Riegel steht beim EINSPIELEN (30.08.2026) und nicht mehr beim
    // Schalten nach live: am 30.08. lagen drei Apps am Orin, die Lizenz traegt
    // drei, und `--deploy` einer vierten ging ohne Widerspruch durch.
    licenseService.checkLimit.mockResolvedValue({ allowed: false, limit: 3, current: 3 });
    db.query
      .mockResolvedValueOnce({ rows: [] }) // die App gibt es noch nicht
      .mockResolvedValueOnce({
        rows: [{ id: 'angebot' }, { id: 'beispielapp' }, { id: 'urlaub2' }],
      });
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/einspielen')
      .send({ version: '1.0.0' });
    expect(res.status).toBe(409);
    expect(licenseService.checkLimit).toHaveBeenCalledWith('maxApps', 3);
    // Die Meldung nennt die Zahl, die die Lizenz traegt, und die Apps, die den
    // Platz belegen -- das Kit gibt sie wortgleich aus.
    expect(res.body.error.message).toMatch(/trägt 3 Apps, es sind 3/);
    expect(res.body.error.message).toMatch(/angebot, beispielapp, urlaub2/);
    expect(res.body.error.details).toEqual({
      grenze: 3,
      belegt: 3,
      apps: ['angebot', 'beispielapp', 'urlaub2'],
      abgewiesen: 'urlaub',
    });
    // Und geschrieben wurde nichts.
    const geschrieben = db.query.mock.calls
      .map(c => String(c[0]))
      .filter(a => /INSERT|UPDATE|DELETE/.test(a));
    expect(geschrieben).toEqual([]);
  });

  test('ein TESTSTAND zaehlt genauso -- er belegt einen Platz', async () => {
    // Die Ruecknahme der H7-Entscheidung: eine App im Teststand hat am Geraet
    // ein Image, einen Container, eine Datenbank je Stand und einen Ordner.
    licenseService.checkLimit.mockResolvedValue({ allowed: false, limit: 3, current: 3 });
    db.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] });
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/einspielen')
      .send({ version: '1.0.0', stand: 'test' });
    expect(res.status).toBe(409);
  });

  test('eine App, die schon da ist, zaehlt sich nicht selbst', async () => {
    // Sonst blockierte ein volles Geraet jedes Update genau der App, die
    // vielleicht den Fehler hat, wegen dem jemand anruft.
    licenseService.checkLimit.mockResolvedValue({ allowed: false, limit: 3, current: 3 });
    einspielenAntworten('live');
    const res = await request(verwaltung())
      .post('/api/apps/urlaub/einspielen')
      .send({ version: '1.0.0', stand: 'live' });
    expect(res.status).toBe(201);
    // Gar nicht erst gefragt: `istNeueApp` hat schon nein gesagt.
    expect(licenseService.checkLimit).not.toHaveBeenCalled();
  });

  test('gezaehlt werden die ANDEREN Apps, nicht die Staende', async () => {
    licenseService.checkLimit.mockResolvedValue({ allowed: true, limit: 3, current: 2 });
    einspielenAntworten('test', { neu: true });
    await request(verwaltung()).post('/api/apps/urlaub/einspielen').send({ version: '1.0.0' });
    const gezaehlt = db.query.mock.calls.find(
      ([sql]) => sql.includes('FROM public.apps') && sql.includes('id <> $1')
    );
    expect(gezaehlt[1]).toEqual(['urlaub']);
    expect(gezaehlt[0]).not.toContain('app_staende');
  });
});

/**
 * Die Abfragen, die eine Auslieferung ausloest, in ihrer Reihenfolge:
 *   1. `app_members`  -- ist die App diesem Menschen freigegeben, und wie weit
 *   2. `app_staende`  -- gibt es diesen Stand ueberhaupt
 *   3. `app_staende`  -- welche Version wird ausgeliefert (appStore.ausliefernAus)
 *
 * Die ersten beiden sind neu in C4. Sie stehen VOR der dritten, und zwar in
 * dieser Reihenfolge: wer eine App nicht freigegeben hat, erfaehrt auch nicht,
 * ob es sie gibt.
 */
function freigegeben(bis = 'live') {
  db.query
    .mockResolvedValueOnce({ rows: [{ stand: bis }] })
    .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })
    .mockResolvedValueOnce({ rows: [{ version: '1.0.0', manifest: MANIFEST }] });
}

describe('GET /api/apps/:id/zugang: die Forward-Auth vor dem Backend einer App', () => {
  test('gibt bei Freigabe 200 und die zwei Koepfe fuer die App', async () => {
    auth.__setUser(MITARBEITER);
    db.query
      .mockResolvedValueOnce({ rows: [{ stand: 'live' }] })
      .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
    const res = await request(verwaltung()).get('/api/apps/urlaub/zugang');
    expect(res.status).toBe(200);
    expect(res.headers['x-arasul-user']).toBe('mia');
    expect(res.headers['x-arasul-role']).toBe('mitarbeiter');
  });

  test('ohne Freigabe 403, und dann steht auch kein Kopf da', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(verwaltung()).get('/api/apps/urlaub/zugang');
    expect(res.status).toBe(403);
    expect(res.headers['x-arasul-user']).toBeUndefined();
  });

  test('ein mitgeschickter X-Arasul-User aendert nichts', async () => {
    // Die Faelschungssicherheit liegt bei Traefik: es LOESCHT die Koepfe aus
    // der eingehenden Anfrage, bevor es sie aus dieser Antwort neu setzt
    // (`forwardauth.authResponseHeaders`). Hier wird die andere Haelfte
    // gehalten -- dass die Antwort den echten Menschen nennt und nicht den,
    // den der Aufrufer behauptet.
    auth.__setUser(MITARBEITER);
    db.query
      .mockResolvedValueOnce({ rows: [{ stand: 'live' }] })
      .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
    const res = await request(verwaltung())
      .get('/api/apps/urlaub/zugang')
      .set('X-Arasul-User', 'chef')
      .set('X-Arasul-Role', 'admin');
    expect(res.headers['x-arasul-user']).toBe('mia');
    expect(res.headers['x-arasul-role']).toBe('mitarbeiter');
  });

  test('der Teststand fragt mit ?stand=test und braucht eine Tester-Freigabe', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ stand: 'live' }] });
    const nein = await request(verwaltung()).get('/api/apps/urlaub/zugang?stand=test');
    expect(nein.status).toBe(403);

    db.query.mockReset();
    db.query
      .mockResolvedValueOnce({ rows: [{ stand: 'test' }] })
      .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
    const ja = await request(verwaltung()).get('/api/apps/urlaub/zugang?stand=test');
    expect(ja.status).toBe(200);
  });

  test('nur lesen (J63): schreibende Anfragen an die App halten an, lesende gehen', async () => {
    auth.__setUser(MITARBEITER);
    licenseService.istNurLesen.mockResolvedValue(true);
    try {
      const nein = await request(verwaltung())
        .get('/api/apps/urlaub/zugang')
        .set('X-Forwarded-Method', 'POST');
      expect(nein.status).toBe(403);
      expect(nein.body.error.code).toBe('NUR_LESEN');
      expect(nein.headers['x-arasul-user']).toBeUndefined();

      db.query
        .mockResolvedValueOnce({ rows: [{ stand: 'live' }] })
        .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
      const ja = await request(verwaltung())
        .get('/api/apps/urlaub/zugang')
        .set('X-Forwarded-Method', 'GET');
      expect(ja.status).toBe(200);
    } finally {
      licenseService.istNurLesen.mockResolvedValue(false);
    }
  });

  test('ein unbekannter Stand ist 400, bevor irgendetwas passiert', async () => {
    const res = await request(verwaltung()).get('/api/apps/urlaub/zugang?stand=vorschau');
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });
});

describe('appZugang.kopfWert: was in einer Kopfzeile stehen darf', () => {
  const { kopfWert } = require('../../src/services/app/appZugang');

  test('laesst einen gewoehnlichen Namen in Ruhe', () => {
    expect(kopfWert('Anna Schmidt')).toBe('Anna Schmidt');
  });

  test('legt Umlaute als UTF-8 ab, statt zu werfen', () => {
    // Node prueft Kopfzeilen gegen [\t\x20-\x7e\x80-\xff]. Ein Name in
    // Schriftzeichen darueber haette JEDEN Aufruf an JEDE App mit 500 beendet.
    for (const name of ['Jürgen Müller', '中村']) {
      const wert = kopfWert(name);
      expect([...wert].every(z => z.charCodeAt(0) <= 0xff)).toBe(true);
      expect(Buffer.from(wert, 'latin1').toString('utf8')).toBe(name);
    }
  });

  test('ein Zeilenumbruch im Namen wird keine zweite Kopfzeile', () => {
    expect(kopfWert('boese\r\nX-Arasul-Role: admin')).toBe('boese  X-Arasul-Role: admin');
  });
});

describe('Auslieferung unter /apps/<id>/: die Freigabe steht davor (C4)', () => {
  test('ohne Sitzung zieht die SEITE zur Anmeldung um', async () => {
    auth.__setUser(null);
    const res = await request(auslieferung()).get('/apps/urlaub/');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/');
    expect(db.query).not.toHaveBeenCalled();
  });

  test('ohne Sitzung bekommt die SCHNITTSTELLE 401 als JSON, keinen Umzug', async () => {
    // Ein `fetch` der App bekaeme auf einen Umzug die Anmeldeseite als HTML
    // zurueck und meldete einen Fehler, der nach einem Fehler der App aussieht.
    auth.__setUser(null);
    const res = await request(auslieferung()).get('/apps/urlaub/api/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  test('angemeldet, aber nicht freigegeben: 403 auf Seite und Schnittstelle', async () => {
    for (const pfad of ['/apps/urlaub/', '/apps/urlaub/api/me']) {
      db.query.mockReset();
      db.query.mockResolvedValueOnce({ rows: [] });
      const res = await request(auslieferung()).get(pfad);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
      // Nach dem Nein wird nicht weiter nachgesehen, auch nicht, ob es die
      // App gibt.
      expect(db.query).toHaveBeenCalledTimes(1);
    }
  });

  test('eine App, die es nicht gibt, ist 403 und nicht 404', async () => {
    // Bis C3 war das ein 404. Seit C4 antwortet die Freigabe zuerst, und die
    // kennt keine App dieses Namens -- sonst waere die Liste der Apps eines
    // Unternehmens fuer jeden Angemeldeten abzaehlbar.
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(auslieferung()).get('/apps/gibt-es-nicht/');
    expect(res.status).toBe(403);
  });

  test('freigegeben, aber diesen Stand gibt es nicht: 404', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ stand: 'test' }] })
      .mockResolvedValueOnce({ rows: [] });
    const res = await request(auslieferung()).get('/apps/urlaub/test/');
    expect(res.status).toBe(404);
  });

  test('nur fuer live freigegeben: der Teststand bleibt zu', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ stand: 'live' }] });
    const res = await request(auslieferung()).get('/apps/urlaub/test/');
    expect(res.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  test('als Tester freigegeben: der Teststand geht auf', async () => {
    freigegeben('test');
    const res = await request(auslieferung()).get('/apps/urlaub/test/');
    expect(res.status).toBe(200);
    expect(db.query.mock.calls[2][1]).toEqual(['urlaub', 'test']);
  });

  test('der Umzug ohne Schraegstrich passiert VOR der Anmeldung', async () => {
    // Er sagt nichts darueber aus, ob es die App gibt oder wer fragt.
    auth.__setUser(null);
    const res = await request(auslieferung()).get('/apps/urlaub');
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/apps/urlaub/');
    expect(db.query).not.toHaveBeenCalled();
  });
});

/**
 * Eine Grenze im Browser ist eine Seite mit einem Satz (J35, 26.09.2026).
 * Der Browser nennt `text/html`; `fetch` und `curl` nennen `*\/*` und
 * bekommen weiter JSON -- das messen die Tests darueber.
 */
describe('Auslieferung unter /apps/<id>/: der Browser bekommt eine Seite statt JSON', () => {
  const BROWSER = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';

  test('nicht freigegeben: 403 als Seite mit einem Satz und dem Weg zur Uebersicht', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(auslieferung()).get('/apps/urlaub/').set('Accept', BROWSER);
    expect(res.status).toBe(403);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Diese App ist für Sie nicht freigegeben');
    expect(res.text).toContain('href="/workspace" target="_top"');
    // Kein Fehlercode und keine Kennung im Text.
    expect(res.text).not.toContain('FORBIDDEN');
    expect(res.text).not.toContain('Sonderregel');
  });

  test('nur Tester: der Satz nennt den Weg zur freigegebenen Fassung', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ stand: 'live' }] });
    const res = await request(auslieferung()).get('/apps/urlaub/test/').set('Accept', BROWSER);
    expect(res.status).toBe(403);
    expect(res.text).toContain('nur ihre Tester');
    expect(res.text).toContain('href="/apps/urlaub/"');
  });

  test('das Theme des Menschen gilt auch hier', async () => {
    auth.__setUser({ ...MITARBEITER, theme: 'dark' });
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(auslieferung()).get('/apps/urlaub/').set('Accept', BROWSER);
    expect(res.text).toContain('<html lang="de" data-theme="dark">');
  });

  test('Schnittstelle und Dateien bleiben JSON, auch fuer einen Browser', async () => {
    for (const pfad of ['/apps/urlaub/api/me', '/apps/urlaub/app.js']) {
      db.query.mockReset();
      db.query.mockResolvedValueOnce({ rows: [] });
      const res = await request(auslieferung()).get(pfad).set('Accept', BROWSER);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    }
  });
});

describe('Was NICHT die Anfrage an eine App ist, faellt aus dem Router', () => {
  // `pfadErkennen` verlaesst den Router mit `next('router')`. Ein einfaches
  // `next()` liefe in die naechste Middleware DIESES Routers, also in die
  // Anmeldung -- und die hat mit `/apps/etwas-anderes` nichts zu tun.
  test.each([
    ['eine unmoegliche Kennung', '/apps/GROSS/'],
    ['die vergebene Kennung test', '/apps/test/'],
  ])('%s: kein 403, sondern durchgereicht', async (_was, pfad) => {
    const res = await request(auslieferung()).get(pfad);
    expect(res.status).toBe(404);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('ein POST ist keine Auslieferung', async () => {
    const res = await request(auslieferung()).post('/apps/urlaub/');
    expect(res.status).toBe(404);
    expect(db.query).not.toHaveBeenCalled();
  });
});

describe('GET /apps/<id>/api/me: der eine Weg unter api/, der der Plattform gehoert', () => {
  test('nennt Namen und Rolle des Angemeldeten', async () => {
    auth.__setUser(MITARBEITER);
    db.query
      .mockResolvedValueOnce({ rows: [{ stand: 'live' }] })
      .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
    const res = await request(auslieferung()).get('/apps/urlaub/api/me');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      app_id: 'urlaub',
      stand: 'live',
      benutzer: 'mia',
      rolle: 'mitarbeiter',
    });
  });

  test('der Teststand hat seinen eigenen', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ stand: 'test' }] })
      .mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
    const res = await request(auslieferung()).get('/apps/urlaub/test/api/me');
    expect(res.body.data.stand).toBe('test');
  });

  test('vergeben ist genau dieser Weg, nicht alles darunter', async () => {
    // `/apps/urlaub/api/meine-antraege` gehoert weiter der App. Kommt es hier
    // an, laeuft ihr Container nicht -- 404 mit Grund, keine Startseite.
    freigegeben();
    const res = await request(auslieferung()).get('/apps/urlaub/api/meine-antraege');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('Auslieferung unter /apps/<id>/', () => {
  test('liefert die Startseite des Livestandes', async () => {
    freigegeben();
    const res = await request(auslieferung()).get('/apps/urlaub/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Urlaub');
  });

  test('liefert eine Datei aus dem Paket', async () => {
    freigegeben();
    const res = await request(auslieferung()).get('/apps/urlaub/app.js');
    expect(res.status).toBe(200);
  });

  test('eine fehlende Datei ist 404, nicht die Startseite', async () => {
    // Sonst bekaeme ein fehlendes Stylesheet HTML zurueck, und der Browser
    // zeigte eine Seite ohne Gestaltung statt eines Fehlers.
    freigegeben();
    const res = await request(auslieferung()).get('/apps/urlaub/gibt-es-nicht.css');
    expect(res.status).toBe(404);
  });

  test('eine Route der App bekommt die Startseite', async () => {
    freigegeben();
    const res = await request(auslieferung()).get('/apps/urlaub/antraege/17');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Urlaub');
  });

  test('ein /api/-Pfad wird NICHT mit der Startseite beantwortet', async () => {
    // Traefik gibt `/apps/<id>/api/` dem Container der App. Kommt eine solche
    // Anfrage trotzdem hier an, laeuft der Container nicht -- und ein Frontend,
    // das auf seine Schnittstelle HTML bekommt, meldet einen Fehler, der nach
    // einem Fehler der App aussieht.
    freigegeben();
    const res = await request(auslieferung()).get('/apps/urlaub/api/hallo');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('Der Schalter „Bildschirmfotos an den Agenten" (J43)', () => {
  const { logSecurityEvent } = require('../../src/utils/auditLog');

  test('der Admin schaltet ihn an; es steht im Protokoll mit vorher und nachher', async () => {
    auth.__setUser(ADMIN);
    logSecurityEvent.mockClear();
    db.query.mockResolvedValueOnce({
      rows: [{ id: 'urlaub', bilder_an_agenten: true, vorher: false }],
    });
    const res = await request(verwaltung())
      .put('/api/apps/urlaub/bilder-an-agenten')
      .send({ erlaubt: true });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ app_id: 'urlaub', bilder_an_agenten: true });
    expect(db.query.mock.calls[0][1]).toEqual(['urlaub', true]);
    expect(logSecurityEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'app_bilder_an_agenten_an',
        details: { app_id: 'urlaub', vorher: false, nachher: true },
      })
    );
  });

  test('ein Mitarbeiter bekommt 403, ohne Wahrheitswert 400, eine fremde App 404', async () => {
    auth.__setUser(MITARBEITER);
    const verboten = await request(verwaltung())
      .put('/api/apps/urlaub/bilder-an-agenten')
      .send({ erlaubt: true });
    expect(verboten.status).toBe(403);

    auth.__setUser(ADMIN);
    const falsch = await request(verwaltung())
      .put('/api/apps/urlaub/bilder-an-agenten')
      .send({ erlaubt: 'ja' });
    expect(falsch.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();

    db.query.mockResolvedValueOnce({ rows: [] });
    const fremd = await request(verwaltung())
      .put('/api/apps/gibtsnicht/bilder-an-agenten')
      .send({ erlaubt: false });
    expect(fremd.status).toBe(404);
  });
});
