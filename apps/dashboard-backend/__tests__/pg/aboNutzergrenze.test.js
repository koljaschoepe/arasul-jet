/**
 * Die Nutzergrenze des Abos ueber die ECHTE App und ein ECHTES Postgres
 * (Beschluss 26.12.2026: Stufen start 5, team 25, firma ohne Grenze).
 *
 * Die Dateien haben genau die Felder, die die Website ausstellt
 * (arasul-website, `aboNutzlast` in apps/web/lib/license.ts), unterschrieben
 * mit einem Wegwerf-Paar. Gemessen wird der Weg des Kunden: einspielen, Konten
 * anlegen bis zur Grenze, Stufe wechseln in beide Richtungen, Ablauf mit
 * Nachfrist, danach nur lesen.
 *
 * Aufruf wie die Nachbardateien (`npm run test:pg` mit `ARASUL_PG_TEST_URL`).
 * ACHTUNG: leert `admin_users`, wie `anmeldungProfilPersonen.test.js`.
 */
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;

jest.setTimeout(60000);

const TAG = 86400_000;
const PASSWORT = 'Start-Passwort-2026!';

beschreibe('Nutzergrenze des Abos gegen echtes Postgres', () => {
  let request;
  let app;
  let db;
  let token;
  let geraet;
  let ordner;
  let datei;
  let paar;
  const umgebungVorher = {};

  const als = (methode, pfad) =>
    request(app)[methode](pfad).set('Authorization', `Bearer ${token}`);

  function aboDatei(stufe, maxUsers, endeInTagen) {
    const nutzlast = Buffer.from(
      JSON.stringify({
        art: 'abo',
        customer: 'Muster GmbH',
        tier: 'professional',
        issued_at: new Date(Date.now() - 60 * TAG).toISOString(),
        expires_at: new Date(Date.now() + endeInTagen * TAG).toISOString(),
        maxApps: -1,
        maxUsers,
        stufe,
        hardware_id: geraet,
      })
    );
    const signatur = crypto.sign('sha256', nutzlast, {
      key: paar.privateKey,
      padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    });
    return `${nutzlast.toString('base64')}.${signatur.toString('base64')}`;
  }

  const spieleEin = (stufe, maxUsers, endeInTagen = 30) =>
    als('post', '/api/license/activate').send({
      licenseKey: aboDatei(stufe, maxUsers, endeInTagen),
    });

  const legeAn = nr =>
    als('post', '/api/benutzer').send({
      vorname: 'Person',
      nachname: `Nummer ${nr}`,
      email: `person${nr}@firma.test`,
    });

  const aktive = async () =>
    (await db.query('SELECT count(*)::int AS n FROM admin_users WHERE is_active')).rows[0].n;

  beforeAll(async () => {
    const ziel = new URL(URL_TEST);
    ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'arasul-abo-'));
    datei = path.join(ordner, 'license.key');
    paar = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    fs.writeFileSync(path.join(ordner, 'public.pem'), paar.publicKey);
    fs.writeFileSync(path.join(ordner, 'machine-id'), '0123456789abcdef0123456789abcdef\n');
    const umgebung = {
      POSTGRES_HOST: ziel.hostname,
      POSTGRES_PORT: ziel.port || '5432',
      POSTGRES_USER: decodeURIComponent(ziel.username),
      POSTGRES_PASSWORD: decodeURIComponent(ziel.password),
      POSTGRES_DB: ziel.pathname.replace(/^\//, ''),
      LICENSE_FILE: datei,
      LICENSE_PUBLIC_KEY_PATH: path.join(ordner, 'public.pem'),
      LICENSE_MACHINE_ID_PATH: path.join(ordner, 'machine-id'),
      COMPOSE_PROFILES: undefined,
    };
    // Vor dem ersten `require`: Pool und Lizenzdienst lesen sie beim Laden.
    for (const [name, wert] of Object.entries(umgebung)) {
      umgebungVorher[name] = process.env[name];
      if (wert === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = wert;
      }
    }

    request = require('supertest');
    db = require('../../src/database');
    ({ app } = require('../../src/server'));
    await db.query(
      `TRUNCATE admin_users, login_attempts, token_blacklist, active_sessions
         RESTART IDENTITY CASCADE`
    );
    await request(app)
      .post('/api/auth/setup')
      .send({ username: 'admin', password: PASSWORT, email: 'admin@firma.test' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: PASSWORT });
    token = res.body.token;
    geraet = (await als('get', '/api/license/fingerprint')).body.hardwareFingerprint;
  });

  afterAll(async () => {
    if (db) {
      await db.close();
    }
    for (const [name, wert] of Object.entries(umgebungVorher)) {
      if (wert === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = wert;
      }
    }
    fs.rmSync(ordner, { recursive: true, force: true });
  });

  test('start: fuenf Konten mit dem Administrator, das sechste ist 409 mit dem Weg zur Preisseite', async () => {
    const res = await spieleEin('start', 5);
    expect(res.status).toBe(200);
    expect(res.body.license).toMatchObject({ valid: true, art: 'abo', customer: 'Muster GmbH' });
    for (const nr of [2, 3, 4, 5]) {
      expect((await legeAn(nr)).status).toBe(201);
    }
    const zuviel = await legeAn(6);
    expect(zuviel.status).toBe(409);
    expect(zuviel.body.error.message).toMatch(/Das Abo dieses Geräts trägt 5 Konten/);
    expect(zuviel.body.error.message).toContain('https://www.arasul.de/preis');
    expect(zuviel.body.error.details).toMatchObject({ grenze: 5, belegt: 5 });
    expect(await aktive()).toBe(5);
  });

  test('gleichzeitige Anfragen kommen nicht an der Grenze vorbei', async () => {
    expect((await spieleEin('team', 6)).status).toBe(200);
    const antworten = await Promise.all([legeAn(6), legeAn(7), legeAn(8)]);
    expect(antworten.map(r => r.status).sort()).toEqual([201, 409, 409]);
    expect(await aktive()).toBe(6);
  });

  test('Wechsel nach team: die neue Grenze gilt sofort', async () => {
    expect((await spieleEin('team', 25)).status).toBe(200);
    expect((await legeAn(9)).status).toBe(201);
    const info = await als('get', '/api/license/info');
    expect(info.body.nutzung.konten).toEqual({ belegt: 7, grenze: 25 });
  });

  test('zurueck auf start: bestehende Konten laufen weiter, neue und stillgelegte kommen nicht dazu', async () => {
    expect((await spieleEin('start', 5)).status).toBe(200);
    expect(await aktive()).toBe(7);
    expect((await als('get', '/api/benutzer')).status).toBe(200);
    const nochmal = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: PASSWORT });
    expect(nochmal.status).toBe(200);
    expect((await legeAn(10)).status).toBe(409);

    // Stilllegen geht, wieder zulassen nicht: es bleiben sechs ueber der Grenze.
    const { rows } = await db.query(
      "SELECT id FROM admin_users WHERE username = 'person9@firma.test'"
    );
    const benutzerService = require('../../src/services/auth/benutzerService');
    await benutzerService.setzeAktiv({ userId: rows[0].id, aktiv: false });
    await expect(
      benutzerService.setzeAktiv({ userId: rows[0].id, aktiv: true })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  test('firma: ohne Grenze', async () => {
    expect((await spieleEin('firma', -1)).status).toBe(200);
    expect((await legeAn(11)).status).toBe(201);
  });

  test('abgelaufen seit 29 Tagen: das Geraet arbeitet weiter und haelt die Grenze der Stufe', async () => {
    expect((await spieleEin('team', 25, -29)).status).toBe(200);
    const info = await als('get', '/api/license/info');
    expect(info.body).toMatchObject({ valid: true, graceMode: true, nurLesen: false });
    expect((await legeAn(12)).status).toBe(201);
    expect((await spieleEin('start', 5, -29)).status).toBe(200);
    expect((await legeAn(13)).status).toBe(409);
  });

  test('abgelaufen seit 31 Tagen: lesen und anmelden geht, anlegen ist 403; eine neue Datei hebt es auf', async () => {
    fs.writeFileSync(datei, aboDatei('team', 25, -31));
    expect((await als('get', '/api/benutzer')).status).toBe(200);
    const angemeldet = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: PASSWORT });
    expect(angemeldet.status).toBe(200);
    const gesperrt = await legeAn(13);
    expect(gesperrt.status).toBe(403);
    expect(gesperrt.body.error.code).toBe('NUR_LESEN');

    expect((await spieleEin('team', 25)).status).toBe(200);
    expect((await legeAn(13)).status).toBe(201);
  });
});
