/**
 * Weiche und Entscheider je Stufe gegen ein ECHTES Postgres (J64, Migration
 * 220, Kontrakt 16).
 *
 * Die Regeln stehen in der SQL selbst: der Entscheider der Stufe zieht den
 * Kreis in der INSERT-Anweisung enger, der Ausgang wird in derselben Anweisung
 * an Anfrage und Lauf geschrieben, die schreibende Anweisung prueft, ob er zur
 * Weiche passt. Eine Attrappe meldete das alles gruen, auch wenn eine Spalte
 * fehlte.
 *
 * Aufruf wie die Nachbardateien (`npm run test:pg` mit `ARASUL_PG_TEST_URL`).
 * Diese Datei legt nur eigene Zeilen an (Praefix `jwe-`) und raeumt sie weg.
 */

const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;

jest.setTimeout(30000);

beschreibe('Weiche und Entscheider je Stufe gegen echtes Postgres', () => {
  let db;
  let runStore;
  let freigabeAnfragen;
  let appStufen;
  const id = {};

  const STUFEN = [{ name: 'pruefung', bezeichnung: 'Prüfung' }, { name: 'inhaber' }];

  async function aufraeumen() {
    await db.query(`DELETE FROM public.approvals WHERE app_id = 'jwe-app'`);
    await db.query(`DELETE FROM flow_runs WHERE app_id = 'jwe-app'`);
    await db.query(`DELETE FROM public.apps WHERE id = 'jwe-app'`);
    await db.query(`DELETE FROM public.admin_users WHERE username LIKE 'jwe-%'`);
  }

  beforeAll(async () => {
    const ziel = new URL(URL_TEST);
    process.env.POSTGRES_HOST = ziel.hostname;
    process.env.POSTGRES_PORT = ziel.port || '5432';
    process.env.POSTGRES_USER = decodeURIComponent(ziel.username);
    process.env.POSTGRES_PASSWORD = decodeURIComponent(ziel.password);
    process.env.POSTGRES_DB = ziel.pathname.replace(/^\//, '');

    db = require('../../src/database');
    runStore = require('../../src/services/flows/runStore');
    freigabeAnfragen = require('../../src/services/flows/freigabeAnfragen');
    appStufen = require('../../src/services/app/appStufen');

    await aufraeumen();
    for (const [name, rolle] of [
      ['jwe-anna', 'mitarbeiter'],
      ['jwe-bernd', 'mitarbeiter'],
      ['jwe-chef', 'admin'],
    ]) {
      const { rows } = await db.query(
        `INSERT INTO public.admin_users (username, password_hash, email, role, is_active)
         VALUES ($1, 'x', $2, $3, true) RETURNING id`,
        [name, `${name}@beispiel.de`, rolle]
      );
      id[name] = Number(rows[0].id);
    }
    await db.query(`INSERT INTO public.apps (id, name) VALUES ('jwe-app', 'JWE Probe')`);
    for (const uid of Object.values(id)) {
      await db.query(
        `INSERT INTO public.app_members (app_id, user_id, stand) VALUES ('jwe-app', $1, 'live')`,
        [uid]
      );
    }
    // Die Stufen nennt ein registrierter Flow (appStufen liest sie dort).
    await db.query(
      `INSERT INTO public.app_flows (app_id, stand, name, version, definition)
       VALUES ('jwe-app', 'live', 'reklamation', '1.0.0', $1::jsonb)`,
      [JSON.stringify({ stufen: STUFEN })]
    );
  });

  afterAll(async () => {
    if (db) {
      await aufraeumen();
      await db.close?.();
    }
  });

  afterEach(() => freigabeAnfragen._reset());

  async function lauf() {
    return runStore.createRun({
      userId: id['jwe-chef'],
      flowName: 'reklamation',
      appId: 'jwe-app',
      stand: 'live',
      einreicherId: id['jwe-anna'],
      freigabeRegel: { ohne_einreicher: true, entscheider_rolle: null, entscheider_ids: null },
    });
  }

  // `anfordern` schreibt in drei Schritten: Anfrage anlegen, zuteilen
  // (`liegt_bei`), Lauf auf `wartend`. Erst mit dem letzten ist die Anfrage
  // fertig. Wer nur auf die Zeile wartet, liest sie manchmal dazwischen, mit
  // `liegt_bei` noch NULL (J88, einmal rot in neun Laeufen).
  async function offeneAnfrage(runId) {
    for (let i = 0; i < 50; i += 1) {
      const { rows } = await db.query(
        `SELECT a.* FROM public.approvals a JOIN flow_runs r ON r.id = a.run_id
          WHERE a.run_id = $1 AND a.status = 'offen' AND r.status = 'wartend'`,
        [runId]
      );
      if (rows.length > 0) {
        return rows[0];
      }
      await new Promise(r => setTimeout(r, 20));
    }
    throw new Error('keine offene Anfrage');
  }

  it('Weiche: der gewaehlte Ausgang steht an Anfrage und Lauf, die App liest ihn', async () => {
    const r = await lauf();
    const wartet = freigabeAnfragen.anfordern({
      runId: r.id,
      appId: 'jwe-app',
      stand: 'live',
      flowName: 'reklamation',
      titel: 'Labor oder Praxis?',
      stufe: 'pruefung',
      stufen: STUFEN,
      ausgaenge: ['Labor', 'Praxis'],
    });
    const a = await offeneAnfrage(r.id);
    expect(a.ausgaenge).toEqual([
      { name: 'labor', bezeichnung: 'Labor' },
      { name: 'praxis', bezeichnung: 'Praxis' },
    ]);
    expect(a.stufe_entscheider).toBeNull();

    // Ohne Ausgang und mit einem fremden: 400 mit den moeglichen.
    await expect(
      freigabeAnfragen.entscheide({ id: a.id, benutzerId: id['jwe-bernd'], status: 'bestaetigt' })
    ).rejects.toThrow(/Weiche: wählen Sie einen Ausgang \(labor, praxis\)/);
    await expect(
      freigabeAnfragen.entscheide({
        id: a.id,
        benutzerId: id['jwe-bernd'],
        status: 'bestaetigt',
        ausgang: 'werkstatt',
      })
    ).rejects.toThrow(/Möglich: labor, praxis/);

    // Das Wort, das der Mensch liest, fuehrt zur Kennung.
    const ergebnis = await freigabeAnfragen.entscheide({
      id: a.id,
      benutzerId: id['jwe-bernd'],
      status: 'bestaetigt',
      ausgang: 'Praxis',
      begruendung: '  Der Patient ist ohnehin heute da.  ',
    });
    expect(ergebnis.ausgang).toBe('praxis');
    expect(ergebnis.begruendung).toBe('Der Patient ist ohnehin heute da.');
    const entschieden = await wartet;
    expect(entschieden.ausgang).toBe('praxis');

    const { rows: laeufe } = await db.query(
      'SELECT ausgang, ausgang_begruendung FROM flow_runs WHERE id = $1',
      [r.id]
    );
    expect(laeufe[0].ausgang).toBe('praxis');
    // J65: die Begruendung steht am Lauf wie an der Anfrage.
    expect(laeufe[0].ausgang_begruendung).toBe('Der Patient ist ohnehin heute da.');
    const [fuerApp] = await freigabeAnfragen.listeFuerApp({
      appId: 'jwe-app',
      stand: 'live',
      runId: r.id,
    });
    expect(fuerApp.ausgang).toBe('praxis');
    expect(fuerApp.ausgaenge).toHaveLength(2);
    expect(fuerApp.begruendung).toBe('Der Patient ist ohnehin heute da.');
  });

  it('Ja/Nein bleibt der Sonderfall: die App liest ja, ein Ausgang wird abgewiesen', async () => {
    const r = await lauf();
    const wartet = freigabeAnfragen.anfordern({
      runId: r.id,
      appId: 'jwe-app',
      stand: 'live',
      flowName: 'reklamation',
      titel: 'Darf das raus?',
    });
    const a = await offeneAnfrage(r.id);
    await expect(
      freigabeAnfragen.entscheide({
        id: a.id,
        benutzerId: id['jwe-bernd'],
        status: 'bestaetigt',
        ausgang: 'labor',
      })
    ).rejects.toThrow(/keine benannten Ausgänge/);
    await freigabeAnfragen.entscheide({
      id: a.id,
      benutzerId: id['jwe-bernd'],
      status: 'bestaetigt',
    });
    await wartet;
    const [fuerApp] = await freigabeAnfragen.listeFuerApp({
      appId: 'jwe-app',
      stand: 'live',
      runId: r.id,
    });
    expect(fuerApp.ausgang).toBe('ja');
    expect(fuerApp.ausgaenge).toBeNull();
    const { rows } = await db.query('SELECT ausgang FROM flow_runs WHERE id = $1', [r.id]);
    expect(rows[0].ausgang).toBeNull();
  });

  it('Entscheider je Stufe: nur er entscheidet, jeder andere hoert, wer dran ist', async () => {
    await appStufen.setzeEntscheider({
      appId: 'jwe-app',
      stufe: 'inhaber',
      benutzerId: id['jwe-chef'],
      durch: id['jwe-chef'],
    });
    const r = await lauf();
    const wartet = freigabeAnfragen.anfordern({
      runId: r.id,
      appId: 'jwe-app',
      stand: 'live',
      flowName: 'reklamation',
      titel: 'Über 400 Euro: Inhaber',
      stufe: 'inhaber',
      stufen: STUFEN,
    });
    const a = await offeneAnfrage(r.id);
    expect(a.stufe_entscheider).toEqual({ konto: 'jwe-chef' });
    expect(a.entscheider_ids.map(Number)).toEqual([id['jwe-chef']]);
    expect(Number(a.liegt_bei)).toBe(id['jwe-chef']);

    // bernd hat Zugang zur App, ist aber nicht der Entscheider der Stufe.
    await expect(
      freigabeAnfragen.entscheide({ id: a.id, benutzerId: id['jwe-bernd'], status: 'bestaetigt' })
    ).rejects.toThrow(/entscheidet nur jwe-chef/);
    await expect(
      freigabeAnfragen.uebernehmen({ id: a.id, benutzerId: id['jwe-bernd'] })
    ).rejects.toThrow(/entscheidet nur jwe-chef/);
    // Die Einreicherin hoert ebenfalls, wer dran ist.
    await expect(
      freigabeAnfragen.entscheide({ id: a.id, benutzerId: id['jwe-anna'], status: 'bestaetigt' })
    ).rejects.toThrow(/Entscheiden kann: jwe-chef/);
    expect(await freigabeAnfragen.listeBeiAnderen(id['jwe-bernd'])).toEqual([]);

    await freigabeAnfragen.entscheide({
      id: a.id,
      benutzerId: id['jwe-chef'],
      status: 'bestaetigt',
    });
    await wartet;
  });

  it('ist der Entscheider der Stufe der Einreicher, scheitert der Schritt mit dem Satz', async () => {
    await appStufen.setzeEntscheider({
      appId: 'jwe-app',
      stufe: 'inhaber',
      benutzerId: id['jwe-anna'],
      durch: id['jwe-chef'],
    });
    const r = await lauf();
    await expect(
      freigabeAnfragen.anfordern({
        runId: r.id,
        appId: 'jwe-app',
        stand: 'live',
        flowName: 'reklamation',
        titel: 'Über 400 Euro: Inhaber',
        stufe: 'inhaber',
        stufen: STUFEN,
      })
    ).rejects.toThrow(/jwe-anna hat eingereicht/);
    const { rows } = await db.query('SELECT status FROM public.approvals WHERE run_id = $1', [
      r.id,
    ]);
    expect(rows.map(z => z.status)).toEqual(['verfallen']);
    const { rows: lr } = await db.query('SELECT status FROM flow_runs WHERE id = $1', [r.id]);
    expect(lr[0].status).not.toBe('wartend');
  });

  it('Entscheider der Stufe und Regel des Laufs ergeben eine gueltige Zeile, nie eine weitere', async () => {
    const mitKonten = konten =>
      runStore.createRun({
        userId: id['jwe-chef'],
        flowName: 'reklamation',
        appId: 'jwe-app',
        stand: 'live',
        einreicherId: id['jwe-anna'],
        freigabeRegel: {
          ohne_einreicher: true,
          entscheider_rolle: null,
          entscheider_ids: konten.map(k => id[k]),
        },
      });
    const anfrage = runId =>
      freigabeAnfragen.anfordern({
        runId,
        appId: 'jwe-app',
        stand: 'live',
        flowName: 'reklamation',
        titel: 'Inhaber',
        stufe: 'inhaber',
        stufen: STUFEN,
      });

    // Person der Stufe steht nicht unter den Konten, die die App benannte.
    await appStufen.setzeEntscheider({
      appId: 'jwe-app',
      stufe: 'inhaber',
      benutzerId: id['jwe-chef'],
      durch: id['jwe-chef'],
    });
    const r1 = await mitKonten(['jwe-bernd']);
    await expect(anfrage(r1.id)).rejects.toThrow(/andere Entscheider benannt/);
    const { rows: keine } = await db.query('SELECT 1 FROM public.approvals WHERE run_id = $1', [
      r1.id,
    ]);
    expect(keine).toHaveLength(0);

    // Rolle der Stufe mit Konten des Laufs: die Konten in der Rolle.
    await appStufen.setzeEntscheider({
      appId: 'jwe-app',
      stufe: 'inhaber',
      rolle: 'admin',
      durch: id['jwe-chef'],
    });
    const r2 = await mitKonten(['jwe-bernd', 'jwe-chef']);
    const wartet = anfrage(r2.id);
    const a = await offeneAnfrage(r2.id);
    expect(a.entscheider_rolle).toBeNull();
    expect(a.entscheider_ids.map(Number)).toEqual([id['jwe-chef']]);
    await freigabeAnfragen.entscheide({
      id: a.id,
      benutzerId: id['jwe-chef'],
      status: 'bestaetigt',
    });
    await wartet;

    // Rolle der Stufe, aber kein benanntes Konto hat sie.
    const r3 = await mitKonten(['jwe-bernd']);
    await expect(anfrage(r3.id)).rejects.toThrow(/andere Entscheider benannt/);
  });

  it('Rolle als Entscheider: nur Administratoren mit Zugang', async () => {
    await appStufen.setzeEntscheider({
      appId: 'jwe-app',
      stufe: 'inhaber',
      rolle: 'admin',
      durch: id['jwe-chef'],
    });
    const { stufen } = await appStufen.liste('jwe-app');
    expect(stufen.find(s => s.stufe === 'inhaber').entscheider).toEqual({ rolle: 'admin' });

    const r = await lauf();
    const wartet = freigabeAnfragen.anfordern({
      runId: r.id,
      appId: 'jwe-app',
      stand: 'live',
      flowName: 'reklamation',
      titel: 'Über 1.500 Euro: Leitung',
      stufe: 'inhaber',
      stufen: STUFEN,
    });
    const a = await offeneAnfrage(r.id);
    await expect(
      freigabeAnfragen.entscheide({ id: a.id, benutzerId: id['jwe-bernd'], status: 'bestaetigt' })
    ).rejects.toThrow(/entscheidet nur ein Administrator.*jwe-chef/);
    await freigabeAnfragen.entscheide({
      id: a.id,
      benutzerId: id['jwe-chef'],
      status: 'bestaetigt',
    });
    await wartet;

    await appStufen.setzeEntscheider({ appId: 'jwe-app', stufe: 'inhaber', durch: id['jwe-chef'] });
    const nachher = await appStufen.liste('jwe-app');
    expect(nachher.stufen.find(s => s.stufe === 'inhaber').entscheider).toBeNull();
  });
});
