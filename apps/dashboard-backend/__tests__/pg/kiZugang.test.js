/**
 * Der externe KI-Zugang gegen ein ECHTES Postgres (J67, Migration 222): die SQL
 * traegt hier die Regel, dass ein Schluessel bleibt, wenn niemand einen nennt,
 * und dass er nie im Klartext in der Zeile steht.
 *
 * Aufruf wie die Nachbardateien (`npm run test:pg` mit `ARASUL_PG_TEST_URL`).
 */

const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'nur-fuer-den-test-mit-genug-laenge-0123456789';

beschreibe('KI-Zugang gegen echtes Postgres', () => {
  let db;
  let kiZugang;
  const profile = process.env.COMPOSE_PROFILES;
  const angaben = {
    name: 'Probe',
    basisUrl: 'https://ki.example/v1',
    modellText: 'text-1',
    modellBild: 'bild-1',
    gleichzeitig: 3,
    durch: null,
  };

  beforeAll(async () => {
    const ziel = new URL(URL_TEST);
    process.env.POSTGRES_HOST = ziel.hostname;
    process.env.POSTGRES_PORT = ziel.port || '5432';
    process.env.POSTGRES_USER = decodeURIComponent(ziel.username);
    process.env.POSTGRES_PASSWORD = decodeURIComponent(ziel.password);
    process.env.POSTGRES_DB = ziel.pathname.replace(/^\//, '');
    process.env.COMPOSE_PROFILES = '';
    db = require('../../src/database');
    kiZugang = require('../../src/services/llm/kiZugang');
    await kiZugang.entferne();
  });
  afterAll(async () => {
    await kiZugang.entferne();
    if (profile === undefined) {
      delete process.env.COMPOSE_PROFILES;
    } else {
      process.env.COMPOSE_PROFILES = profile;
    }
    await db.close?.();
  });

  it('setzt, zeigt ohne Schlüssel, behält ihn und entfernt ihn', async () => {
    expect(await kiZugang.uebersicht()).toEqual({
      zugang: null,
      lokale_ki: false,
      wird_benutzt: false,
    });
    expect(await kiZugang.fuerAufruf()).toBeNull();

    const gesetzt = await kiZugang.setze({ ...angaben, schluessel: 'sk-geheim-9876' });
    expect(gesetzt).toMatchObject({ endet_auf: '9876', schluessel_hinterlegt: true });
    expect(JSON.stringify(await kiZugang.uebersicht())).not.toContain('sk-geheim');
    const { rows } = await db.query('SELECT schluessel FROM public.ki_zugang');
    expect(rows).toHaveLength(1);
    expect(rows[0].schluessel.toString('latin1')).not.toContain('geheim');

    // Ohne Angabe bleibt der Schluessel, auf demselben Server.
    await kiZugang.setze({ ...angaben, basisUrl: 'https://ki.example/v2', modellText: 'text-2' });
    expect(await kiZugang.fuerAufruf()).toEqual({
      quelle: 'geraet',
      anbieter: 'Probe',
      modell: 'text-2',
      modellBild: 'bild-1',
      basisUrl: 'https://ki.example/v2',
      schluessel: 'sk-geheim-9876',
      gleichzeitig: 3,
    });

    // Ein anderer Server bekommt ihn nicht.
    await expect(
      kiZugang.setze({ ...angaben, basisUrl: 'https://anderswo.example/v1' })
    ).rejects.toThrow(/anderen Server/);
    expect((await kiZugang.fuerAufruf()).basisUrl).toBe('https://ki.example/v2');

    await kiZugang.setze({
      ...angaben,
      basisUrl: 'http://modellserver.lan:8000/v1',
      schluessel: null,
      modellBild: null,
    });
    expect(await kiZugang.fuerAufruf()).toMatchObject({ schluessel: null, modellBild: null });
    expect((await kiZugang.hole()).endet_auf).toBeNull();

    expect(await kiZugang.entferne()).toEqual({ entfernt: true });
    expect(await kiZugang.hole()).toBeNull();
  });

  it('es gibt höchstens eine Zeile', async () => {
    await expect(
      db.query(
        "INSERT INTO public.ki_zugang (id, name, basis_url, modell_text) VALUES (2, 'x', 'y', 'z')"
      )
    ).rejects.toThrow(/ki_zugang_eine_zeile/);
  });
});
