/**
 * Die Betriebsart der KI gegen ein ECHTES Postgres (J68): was am Geraet
 * verfuegbar ist und welche App ohne lokale KI ein Modell vermisst, entscheidet
 * hier die SQL. Dazu der Schluessel eines Flows beim Wechsel des Servers.
 *
 * Aufruf wie die Nachbardateien (`npm run test:pg` mit `ARASUL_PG_TEST_URL`).
 */

const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'nur-fuer-den-test-mit-genug-laenge-0123456789';

beschreibe('Betriebsart gegen echtes Postgres', () => {
  let db;
  let betriebsart;
  let kiZugang;
  let flowSettings;
  let schrittModelle;
  const profile = process.env.COMPOSE_PROFILES;
  const zugang = {
    name: 'Probe',
    basisUrl: 'https://ki.example/v1',
    schluessel: 'sk-probe-1234',
    modellText: 'text-1',
    modellBild: null,
    gleichzeitig: 4,
    durch: null,
  };
  const APPS = [
    'jba-flow',
    'jba-bild',
    'jba-aus',
    'jba-eigen',
    'jba-manifest',
    'jba-ohne',
    'jba-frei',
  ];

  async function raeume() {
    await kiZugang.entferne();
    await db.query('DELETE FROM public.flow_settings WHERE app_id = ANY($1)', [APPS]);
    await db.query('DELETE FROM public.apps WHERE id = ANY($1)', [APPS]);
  }
  async function app(id, { modelle = [], schritte = null } = {}) {
    await db.query('INSERT INTO public.apps (id, name) VALUES ($1, $1)', [id]);
    await db.query(
      `INSERT INTO public.app_staende (app_id, stand, version, manifest)
       VALUES ($1, 'live', '1.0.0', $2)`,
      [id, { id, modelle }]
    );
    if (schritte) {
      await db.query(
        `INSERT INTO public.app_flows (app_id, stand, name, version, definition)
         VALUES ($1, 'live', 'lauf', '1.0.0', $2)`,
        [id, { name: 'lauf', schritte }]
      );
    }
  }
  const betroffen = async () =>
    (await schrittModelle.hinweise()).filter(h => APPS.includes(h.app_id)).map(h => h.app_id);

  beforeAll(async () => {
    const ziel = new URL(URL_TEST);
    process.env.POSTGRES_HOST = ziel.hostname;
    process.env.POSTGRES_PORT = ziel.port || '5432';
    process.env.POSTGRES_USER = decodeURIComponent(ziel.username);
    process.env.POSTGRES_PASSWORD = decodeURIComponent(ziel.password);
    process.env.POSTGRES_DB = ziel.pathname.replace(/^\//, '');
    process.env.COMPOSE_PROFILES = '';
    db = require('../../src/database');
    betriebsart = require('../../src/services/llm/betriebsart');
    kiZugang = require('../../src/services/llm/kiZugang');
    flowSettings = require('../../src/services/flows/flowSettings');
    schrittModelle = require('../../src/services/flows/schrittModelle');
    await raeume();
    await app('jba-flow', { schritte: [{ name: 'a', typ: 'subagent' }] });
    await app('jba-bild', {
      schritte: [{ name: 'a', typ: 'subagent', faehigkeiten: { bild: true } }],
    });
    await app('jba-aus', { schritte: [{ name: 'a', typ: 'subagent' }] });
    await flowSettings.setzeAktiv({ appId: 'jba-aus', flowName: 'lauf', aktiv: false });
    await app('jba-eigen', { schritte: [{ name: 'a', typ: 'subagent' }] });
    await flowSettings.setzeExtern({
      appId: 'jba-eigen',
      flowName: 'lauf',
      anbieter: 'Eigen',
      modell: 'm',
      basisUrl: 'https://eins.example/v1',
      schluessel: 'sk-eins-1111',
    });
    await app('jba-manifest', { modelle: ['irgendeins'] });
    await app('jba-ohne');
    // Nur eine Freigabe: braucht keine KI und meldet sich nie (J73).
    await app('jba-frei', {
      schritte: [{ name: 'a', typ: 'werkzeug', werkzeug: 'freigabe_anfordern' }],
    });
  });
  beforeEach(() => {
    process.env.COMPOSE_PROFILES = '';
  });
  afterAll(async () => {
    await raeume();
    if (profile === undefined) {
      delete process.env.COMPOSE_PROFILES;
    } else {
      process.env.COMPOSE_PROFILES = profile;
    }
    await db.close?.();
  });

  it('ohne: nichts verfügbar, und genau die Apps mit Modell melden sich', async () => {
    expect(await betriebsart.lage()).toEqual({
      betriebsart: 'ohne',
      lokal: false,
      extern: false,
      text: false,
      bild: false,
      einbettung: false,
      anbieter: null,
      flows_ohne_ki: true,
    });
    expect(await betriebsart.modelle()).toEqual({ modelle: [], standard: null });
    expect(await betroffen()).toEqual(['jba-bild', 'jba-flow', 'jba-manifest']);
  });

  it('extern: der Zugang, ohne Bildmodell meldet sich nur, wer Bilder liest', async () => {
    await kiZugang.setze(zugang);
    expect(await betriebsart.lage()).toMatchObject({
      betriebsart: 'extern',
      extern: true,
      text: true,
      bild: false,
      einbettung: false,
      anbieter: 'Probe',
    });
    expect(await betroffen()).toEqual(['jba-bild']);

    await kiZugang.setze({ ...zugang, modellBild: 'bild-1' });
    expect(await betroffen()).toEqual([]);
    const { modelle, standard } = await betriebsart.modelle();
    expect(standard).toBe('text-1');
    expect(modelle.map(m => [m.id, m.supports_vision_input])).toEqual([
      ['text-1', false],
      ['bild-1', true],
    ]);
  });

  it('lokal: ein eingetragener Zugang ruht', async () => {
    await kiZugang.setze(zugang);
    process.env.COMPOSE_PROFILES = 'lokale-ki';
    expect(await betriebsart.lage()).toMatchObject({
      betriebsart: 'lokal',
      lokal: true,
      extern: false,
      einbettung: true,
      anbieter: null,
    });
    expect((await betriebsart.modelle()).modelle.map(m => m.id)).not.toContain('text-1');
  });

  it('ein Flow behält seinen Schlüssel nur, solange der Server derselbe ist', async () => {
    const auf = mehr =>
      flowSettings.setzeExtern({
        appId: 'jba-eigen',
        flowName: 'lauf',
        anbieter: 'Eigen',
        modell: 'm2',
        basisUrl: 'https://eins.example/v2',
        ...mehr,
      });
    const lies = () => flowSettings.externerZugang({ appId: 'jba-eigen', flowName: 'lauf' });

    expect((await auf({})).extern_endet_auf).toBe('1111');
    expect((await lies()).schluessel).toBe('sk-eins-1111');

    await expect(auf({ basisUrl: 'https://zwei.example/v1' })).rejects.toThrow(/anderen Server/);
    expect((await lies()).basisUrl).toBe('https://eins.example/v2');

    await auf({ basisUrl: 'https://zwei.example/v1', schluessel: null });
    expect(await lies()).toMatchObject({ basisUrl: 'https://zwei.example/v1', schluessel: null });
  });
});
