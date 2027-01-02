/**
 * Die Schluessel fuer das Ara-Kit in der Verwaltung (J83), gegen ein ECHTES
 * Postgres und die ECHTE App: wer sie sieht, was Widerrufen und Ersetzen an einer
 * Anfrage mit dem Schluessel aendern.
 *
 * Aufruf und Warnung wie in `anmeldungProfilPersonen.test.js`: die Reihe LEERT
 * `admin_users`. Nur gegen eine Wegwerf-Datenbank.
 */
const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;
jest.setTimeout(60000);

const PASSWORT = 'Mein-Passwort-2027!';

beschreibe('Kit-Schluessel gegen echtes Postgres', () => {
  let request;
  let app;
  let db;
  let generateApiKey;
  const token = {};
  const ids = {};

  const als = (wer, methode, pfad, rumpf) => {
    const anfrage = request(app)
      [methode](`/api/kit-schluessel${pfad}`)
      .set('Authorization', `Bearer ${token[wer]}`);
    return rumpf ? anfrage.send(rumpf) : anfrage;
  };
  const liste = async () => (await als('zweite', 'get', '')).body.data;
  /** Was ein Kit mit dem Schluessel bekommt: 401 heisst, er gilt nicht. */
  const kit = async schluessel =>
    (await request(app).get('/api/v1/external/contract').set('X-API-Key', schluessel)).status;
  /** Wie ihn die Einrichtung bis 0.21.0 anlegte: ohne Herkunft in `metadata`. */
  const ausDerEinrichtung = () =>
    generateApiKey(
      'Ara-Kit (Erstinstallation)',
      'Schluessel fuer das Ara-Kit (app:deploy). Angelegt mit scripts/util/kit-schluessel.sh.',
      ids.erste,
      { allowedEndpoints: ['app:deploy'] }
    );

  beforeAll(async () => {
    const ziel = new URL(URL_TEST);
    process.env.POSTGRES_HOST = ziel.hostname;
    process.env.POSTGRES_PORT = ziel.port || '5432';
    process.env.POSTGRES_USER = decodeURIComponent(ziel.username);
    process.env.POSTGRES_PASSWORD = decodeURIComponent(ziel.password);
    process.env.POSTGRES_DB = ziel.pathname.replace(/^\//, '');
    request = require('supertest');
    db = require('../../src/database');
    ({ generateApiKey } = require('../../src/middleware/apiKeyAuth'));
    ({ app } = require('../../src/server'));
    await db.query('TRUNCATE admin_users RESTART IDENTITY CASCADE');
    const hash = await require('bcrypt').hash(PASSWORT, 4);
    for (const [name, rolle] of [
      ['erste', 'admin'],
      ['zweite', 'admin'],
      ['petra', 'mitarbeiter'],
    ]) {
      const { rows } = await db.query(
        `INSERT INTO admin_users (username, password_hash, email, role, is_active)
         VALUES ($1, $2, $3, $4, true) RETURNING id`,
        [name, hash, `${name}@firma.de`, rolle]
      );
      ids[name] = rows[0].id;
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: name, password: PASSWORT });
      token[name] = res.body.token;
    }
  });
  beforeEach(() => db.query('DELETE FROM public.api_keys'));
  afterAll(() => db.close?.());

  test('ein zweiter Administrator sieht und widerruft den aus der Einrichtung', async () => {
    const { key, keyId } = await ausDerEinrichtung();
    expect(await kit(key)).toBe(200);

    const [zeile, ...rest] = await liste();
    expect(rest).toEqual([]);
    expect(zeile).toMatchObject({
      id: keyId,
      praefix: key.slice(0, 12),
      herkunft: 'einrichtung',
      konto: 'erste',
      bereiche: ['app:deploy'],
      laeuft_ab_am: null,
    });
    // „Zuletzt benutzt" schreibt die Anfrage nebenher, ohne dass jemand wartet.
    for (let i = 0; i < 50 && !(await liste())[0].zuletzt_benutzt_am; i++) {
      await new Promise(weiter => setTimeout(weiter, 20));
    }
    expect((await liste())[0].zuletzt_benutzt_am).toBeTruthy();
    expect(JSON.stringify(await liste())).not.toContain(key);

    expect((await als('zweite', 'delete', `/${keyId}`)).status).toBe(200);
    expect(await kit(key)).toBe(401);
    expect(await liste()).toEqual([]);
    expect((await als('zweite', 'delete', `/${keyId}`)).status).toBe(404);
  });

  test('wer kein Administrator ist, kommt nicht heran', async () => {
    const { key, keyId } = await ausDerEinrichtung();
    expect((await als('petra', 'get', '')).status).toBe(403);
    expect((await als('petra', 'delete', `/${keyId}`)).status).toBe(403);
    expect((await als('petra', 'post', '', { name: 'X', bereich: 'app:deploy' })).status).toBe(403);
    expect(await kit(key)).toBe(200);
  });

  test('widerrufen laesst sich nur, was in der Liste steht', async () => {
    await db.query(
      "INSERT INTO apps (id, name) VALUES ('probe-j83', 'Probe') ON CONFLICT DO NOTHING"
    );
    const fremd = [
      await generateApiKey('App', null, ids.erste, { appId: 'probe-j83', stand: 'live' }),
      await generateApiKey('Abgelaufen', null, ids.erste, {
        allowedEndpoints: ['system:update'],
        expiresAt: '2026-01-01T00:00:00Z',
      }),
    ];
    expect(await liste()).toEqual([]);
    for (const { keyId } of fremd) {
      expect((await als('erste', 'delete', `/${keyId}`)).status).toBe(404);
    }
    const { rows } = await db.query('SELECT bool_and(is_active) AS alle FROM public.api_keys');
    expect(rows[0].alle).toBe(true);
    await db.query("DELETE FROM apps WHERE id = 'probe-j83'");
  });

  test('ein Schluessel ohne Bereich des Kits steht da und laesst sich widerrufen (J78)', async () => {
    const { key, keyId } = await generateApiKey('Automatik', null, ids.erste, {
      allowedEndpoints: ['flow:run'],
    });
    await ausDerEinrichtung();
    expect((await liste()).map(s => [s.name, s.fuer_kit])).toEqual([
      ['Ara-Kit (Erstinstallation)', true],
      ['Automatik', false],
    ]);
    expect((await als('zweite', 'delete', `/${keyId}`)).status).toBe(200);
    expect(await kit(key)).toBe(401);
  });

  test('ein Name ueber 100 Zeichen ist eine Meldung, kein Datenbankfehler (J78)', async () => {
    const anlegen = name =>
      request(app)
        .post('/api/v1/external/api-keys')
        .set('Authorization', `Bearer ${token.erste}`)
        .send({ name, allowed_endpoints: ['app:deploy'] });
    expect((await anlegen('n'.repeat(100))).status).toBe(200);
    const zuLang = await anlegen('n'.repeat(101));
    expect(zuLang.status).toBe(400);
    expect(JSON.stringify(zuLang.body)).toContain('höchstens 100 Zeichen');
  });

  test('ein neuer entwertet den alten nur, wenn jemand ihn ersetzen will', async () => {
    const alt = await ausDerEinrichtung();
    const daneben = await als('erste', 'post', '', { name: 'Kit Meier', bereich: 'app:deploy' });
    expect(daneben.status).toBe(201);
    expect(daneben.body.data.ersetzt).toBeNull();
    expect(await kit(alt.key)).toBe(200);
    expect(await kit(daneben.body.data.schluessel)).toBe(200);

    const neu = await als('erste', 'post', '', {
      name: 'Kit Meier neu',
      bereich: 'app:deploy',
      ersetzt: alt.keyId,
    });
    expect(neu.status).toBe(201);
    expect(neu.body.data.ersetzt).toMatchObject({ id: alt.keyId });
    expect(await kit(alt.key)).toBe(401);
    expect(await kit(neu.body.data.schluessel)).toBe(200);
    expect((await liste()).map(s => [s.name, s.herkunft])).toEqual([
      ['Kit Meier neu', 'verwaltung'],
      ['Kit Meier', 'verwaltung'],
    ]);
  });

  test('gilt der alte nicht mehr, entsteht auch kein neuer', async () => {
    const alt = await ausDerEinrichtung();
    await als('erste', 'delete', `/${alt.keyId}`);
    const res = await als('erste', 'post', '', {
      name: 'Zu spät',
      bereich: 'app:deploy',
      ersetzt: alt.keyId,
    });
    expect(res.status).toBe(409);
    expect(await liste()).toEqual([]);
  });

  test('ein fremder Bereich und ein leerer Name werden abgewiesen', async () => {
    expect((await als('erste', 'post', '', { name: 'X', bereich: 'flow:run' })).status).toBe(400);
    expect((await als('erste', 'post', '', { name: ' ', bereich: 'app:deploy' })).status).toBe(400);
  });

  // Das Kit mit Sitzung geht weiter ueber `/api/v1/external/api-keys`.
  test('ein Schluessel, den das Kit ueber die Schnittstelle anlegt, steht auch hier', async () => {
    const res = await request(app)
      .post('/api/v1/external/api-keys')
      .set('Authorization', `Bearer ${token.erste}`)
      .send({ name: 'Ara-Kit', allowed_endpoints: ['app:deploy'] });
    expect(res.status).toBe(200);
    expect(await liste()).toEqual([
      expect.objectContaining({ id: res.body.key_id, herkunft: 'schnittstelle' }),
    ]);
  });
});
