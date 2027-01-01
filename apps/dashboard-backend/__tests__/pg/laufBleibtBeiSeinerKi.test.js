/**
 * Ein wartender Lauf bleibt bei der KI, mit der er begann (J79, Migration 225),
 * gegen ein ECHTES Postgres und mit einem echten HTTP-Server als Anbieter: die
 * Zusage lautet „dort kommt nichts an", und gezaehlt wird, was ankommt.
 *
 * Der Weg ist der des Geraets nach einem Neustart: `flowRunner.fortsetzen` liest
 * die Zeile, `appFlows` den Flow samt Einstellung, `modellWeg` den Zugang.
 *
 * Aufruf wie die Nachbardateien (`npm run test:pg` mit `ARASUL_PG_TEST_URL`).
 * Diese Datei legt nur eigene Zeilen an (Praefix `lbk-`) und raeumt sie weg.
 */

const fs = require('fs');
const http = require('http');
const path = require('path');

const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'nur-fuer-den-test-mit-genug-laenge-0123456789';

const MIGRATION = path.join(
  __dirname,
  '../../../../services/postgres/init/225_lauf_ki_weg_j79.sql'
);
const APP = 'lbk-app';

jest.setTimeout(30000);

beschreibe('Ein wartender Lauf bleibt bei seiner KI, gegen echtes Postgres', () => {
  let db;
  let flowRunner;
  let flowSettings;
  let kiZugang;
  let runStore;
  let benutzer;
  let server;
  let adresse;
  let angekommen;
  const profile = process.env.COMPOSE_PROFILES;

  async function aufraeumen() {
    await db.query(`DELETE FROM public.approvals WHERE app_id = $1`, [APP]);
    await db.query(`DELETE FROM flow_runs WHERE app_id = $1`, [APP]);
    await db.query(`DELETE FROM public.ki_aufrufe WHERE app_id = $1`, [APP]);
    await db.query(`DELETE FROM public.flow_settings WHERE app_id = $1`, [APP]);
    await db.query(`DELETE FROM public.app_flows WHERE app_id = $1`, [APP]);
    await db.query(`DELETE FROM public.apps WHERE id = $1`, [APP]);
    await db.query(`DELETE FROM public.admin_users WHERE username LIKE 'lbk-%'`);
  }

  beforeAll(async () => {
    const ziel = new URL(URL_TEST);
    process.env.POSTGRES_HOST = ziel.hostname;
    process.env.POSTGRES_PORT = ziel.port || '5432';
    process.env.POSTGRES_USER = decodeURIComponent(ziel.username);
    process.env.POSTGRES_PASSWORD = decodeURIComponent(ziel.password);
    process.env.POSTGRES_DB = ziel.pathname.replace(/^\//, '');
    process.env.COMPOSE_PROFILES = '';

    db = require('../../src/database');
    flowRunner = require('../../src/services/flows/flowRunner');
    flowSettings = require('../../src/services/flows/flowSettings');
    kiZugang = require('../../src/services/llm/kiZugang');
    runStore = require('../../src/services/flows/runStore');
    const { FlowDefinition } = require('../../src/schemas/flows');

    server = http.createServer((req, res) => {
      req.resume();
      req.on('end', () => {
        angekommen += 1;
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(
          JSON.stringify({
            choices: [{ message: { role: 'assistant', content: '{"text": "Fertig."}' } }],
          })
        );
      });
    });
    await new Promise(fertig => server.listen(0, fertig));
    adresse = `http://127.0.0.1:${server.address().port}/v1`;

    await aufraeumen();
    const { rows } = await db.query(
      `INSERT INTO public.admin_users (username, password_hash, email, role, is_active)
       VALUES ('lbk-admin', 'x', 'lbk-admin@beispiel.de', 'admin', true) RETURNING id`
    );
    benutzer = Number(rows[0].id);
    await db.query(`INSERT INTO public.apps (id, name) VALUES ($1, 'LBK Probe')`, [APP]);
    const schreiben = { name: 'schreiben', typ: 'subagent', rolle: 'schreiber', auftrag: 'Los.' };
    const rollen = [{ name: 'schreiber', ergebnis: { felder: ['text'] }, prompt: 'Schreib.' }];
    for (const [name, schritte] of [
      [
        'wartend',
        [
          {
            name: 'freigeben',
            typ: 'werkzeug',
            werkzeug: 'freigabe_anfordern',
            parameter: { titel: 'Darf das raus?' },
          },
          schreiben,
        ],
      ],
      ['gleich', [schreiben]],
    ]) {
      await db.query(
        `INSERT INTO public.app_flows (app_id, stand, name, version, definition)
         VALUES ($1, 'live', $2, '1.0.0', $3::jsonb)`,
        [
          APP,
          name,
          JSON.stringify(
            FlowDefinition.parse({
              name,
              systemPrompt: 'Fasse zusammen.',
              werkzeuge: ['freigabe_anfordern', 'subagent'],
              rollen,
              schritte,
            })
          ),
        ]
      );
    }
  });

  beforeEach(async () => {
    angekommen = 0;
    await kiZugang.entferne();
    await db.query(`DELETE FROM public.flow_settings WHERE app_id = $1`, [APP]);
  });

  afterAll(async () => {
    await kiZugang.entferne();
    await aufraeumen();
    if (profile === undefined) {
      delete process.env.COMPOSE_PROFILES;
    } else {
      process.env.COMPOSE_PROFILES = profile;
    }
    server.closeAllConnections();
    await new Promise(fertig => server.close(fertig));
    await db.close?.();
  });

  const zugangEintragen = () =>
    kiZugang.setze({
      name: 'Probe',
      basisUrl: adresse,
      schluessel: null,
      modellText: 'text-1',
      modellBild: null,
      gleichzeitig: 2,
      durch: null,
    });
  const amFlowEintragen = () =>
    flowSettings.setzeExtern({
      appId: APP,
      flowName: 'wartend',
      anbieter: 'Am Flow',
      modell: 'flow-1',
      basisUrl: adresse,
      schluessel: null,
    });

  /** Ein Lauf, wie ihn ein Neustart hinterlaesst: bestaetigt, kein Prozess fuehrt ihn. */
  async function wartenderLauf(kiWeg) {
    const { id } = await runStore.createRun({
      userId: benutzer,
      flowName: 'wartend',
      appId: APP,
      stand: 'live',
    });
    if (kiWeg) {
      await runStore.merkeKiWeg({ runId: id, kiWeg });
    }
    const schritt = await runStore.startStep({
      runId: id,
      kind: 'werkzeug',
      name: 'freigabe_anfordern',
    });
    await db.query(
      `UPDATE flow_runs SET status = 'wartend', fortsetzung = $2::jsonb WHERE id = $1`,
      [id, JSON.stringify({ schritt: 0, name: 'freigeben', schritt_id: Number(schritt.id) })]
    );
    await db.query(
      `INSERT INTO public.approvals (run_id, app_id, stand, flow_name, titel, status, frist, entschieden_am)
       VALUES ($1, $2, 'live', 'wartend', 'Darf das raus?', 'bestaetigt', NOW() + interval '1 hour', NOW())`,
      [id, APP]
    );
    return Number(id);
  }

  async function ende(runId) {
    for (let i = 0; i < 100; i++) {
      const lauf = await runStore.getRun({ runId, userId: benutzer });
      if (runStore.ENDZUSTAENDE.has(lauf.status)) {
        return lauf;
      }
      await new Promise(weiter => {
        setTimeout(weiter, 50);
      });
    }
    return runStore.getRun({ runId, userId: benutzer });
  }

  it.each([
    ['der Zugang des Geräts', () => zugangEintragen(), 'Probe'],
    ['ein Anbieter am Flow', () => amFlowEintragen(), 'Am Flow'],
  ])('lokal begonnen, dann kommt %s: nichts geht dorthin', async (_was, eintragen, name) => {
    const runId = await wartenderLauf({ ort: 'lokal', modell: 'qwen' });
    await eintragen();
    expect(await flowRunner.fortsetzen({ runId })).toBe(true);
    const lauf = await ende(runId);
    expect(lauf.status).toBe('fehler');
    expect(lauf.error).toBe(
      'Dieser Lauf hat mit der KI an diesem Gerät begonnen, und die gibt es nicht mehr. ' +
        `An „${name}“ geht er nicht von selbst. Bitte neu einreichen.`
    );
    expect(angekommen).toBe(0);
  });

  it('bei diesem Anbieter begonnen: er geht dort bis zum Ende (Gegenprobe)', async () => {
    const runId = await wartenderLauf({ ort: 'extern', server: new URL(adresse).origin });
    await zugangEintragen();
    await flowRunner.fortsetzen({ runId });
    expect(await ende(runId)).toMatchObject({ status: 'fertig', error: null });
    expect(angekommen).toBe(2);
  });

  it('der Start hält fest, wo der Lauf rechnet', async () => {
    await zugangEintragen();
    const { runId } = await flowRunner.starten({
      flowName: 'gleich',
      userId: benutzer,
      appId: APP,
      stand: 'live',
    });
    expect(await ende(runId)).toMatchObject({
      status: 'fertig',
      ki_weg: { ort: 'extern', server: new URL(adresse).origin },
    });
  });

  it('beim Update wartende Läufe: nachgetragen wird nur, was belegt ist', async () => {
    const migration = () => db.query(fs.readFileSync(MIGRATION, 'utf8'));
    const weg = async id =>
      (await db.query('SELECT ki_weg FROM flow_runs WHERE id = $1', [id])).rows[0].ki_weg;
    const { rows } = await db.query('SELECT count(*)::int AS n FROM public.llm_installed_models');
    expect(rows[0].n).toBe(0);

    // Ohne Zugang begonnen: kein Beleg. Danach mit Zugang: einer.
    const davor = await wartenderLauf(null);
    await zugangEintragen();
    const danach = await wartenderLauf(null);

    // Gab es je ein Modell am Geraet, kann der Zugang damals geruht haben.
    await db.query(
      `INSERT INTO public.llm_installed_models (id, status) VALUES ('lbk-modell', 'available')`
    );
    try {
      await migration();
      expect(await weg(danach)).toBeNull();
    } finally {
      await db.query(`DELETE FROM public.llm_installed_models WHERE id = 'lbk-modell'`);
    }

    await migration();
    expect(await weg(davor)).toBeNull();
    expect(await weg(danach)).toEqual({ ort: 'extern', server: new URL(adresse).origin });

    // Am Flow eingetragen: gilt vor allem anderen, Gross- und Standardport wie im Code.
    await flowSettings.setzeExtern({
      appId: APP,
      flowName: 'wartend',
      anbieter: 'Am Flow',
      modell: 'flow-1',
      basisUrl: 'https://KI.Example:443/v1',
      schluessel: null,
    });
    const amFlow = await wartenderLauf(null);
    await migration();
    expect(await weg(davor)).toBeNull();
    expect(await weg(amFlow)).toEqual({
      ort: 'extern',
      server: new URL('https://KI.Example:443/v1').origin,
    });
  });
});
