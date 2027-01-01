/**
 * Zweiter Faktor, Fehlversuche je Herkunft und Startpasswort im oeffentlichen
 * Betrieb (J75), gegen ein ECHTES Postgres und die ECHTE App.
 *
 * Aufruf und Warnung wie in `anmeldungProfilPersonen.test.js`: die Reihe LEERT
 * `admin_users`. Nur gegen eine Wegwerf-Datenbank.
 *
 * Die Adresse des Aufrufers kommt aus `X-Forwarded-For`, wie hinter Traefik.
 */

const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;
jest.setTimeout(60000);

const PASSWORT = 'Mein-Passwort-2027!';
const BUERO = '192.0.2.10';
const FREMD = '198.51.100.7';

beschreibe('Zweiter Faktor und Anmeldeschutz gegen echtes Postgres', () => {
  let request;
  let app;
  let db;
  let totp;
  let token;
  let geheimnis;
  let codes;
  let browser; // das Cookie des bekannten Browsers
  let alterBrowser; // dasselbe von vor dem Einschalten

  const anmelden = (rumpf, { ip = BUERO, cookie } = {}) => {
    const anfrage = request(app).post('/api/auth/login').set('X-Forwarded-For', ip);
    return (cookie ? anfrage.set('Cookie', cookie) : anfrage).send(rumpf);
  };
  const mit = (anfrage, t = token) => anfrage.set('Authorization', `Bearer ${t}`);
  const geraeteCookie = res =>
    res.headers['set-cookie'].find(c => c.startsWith('arasul_geraet_')).split(';')[0];
  /** Der aktuelle Code; der Zaehler faellt zurueck, sonst wartete die Reihe 30 s je Schritt. */
  const frischerCode = async () => {
    await db.query('UPDATE zweiter_faktor SET letzter_zaehler = 0');
    return totp.codeFuer(geheimnis, totp.zaehlerJetzt());
  };
  const falscherCode = () => {
    const nah = [-1, 0, 1, 2].map(d => totp.codeFuer(geheimnis, totp.zaehlerJetzt() + d));
    return ['000000', '111111', '222222', '333333', '444444'].find(c => !nah.includes(c));
  };

  beforeAll(async () => {
    const ziel = new URL(URL_TEST);
    process.env.POSTGRES_HOST = ziel.hostname;
    process.env.POSTGRES_PORT = ziel.port || '5432';
    process.env.POSTGRES_USER = decodeURIComponent(ziel.username);
    process.env.POSTGRES_PASSWORD = decodeURIComponent(ziel.password);
    process.env.POSTGRES_DB = ziel.pathname.replace(/^\//, '');
    delete process.env.COMPOSE_PROFILES;
    delete process.env.ARASUL_ZUGANG;
    request = require('supertest');
    db = require('../../src/database');
    totp = require('../../src/utils/totp');
    ({ app } = require('../../src/server'));
    await db.query(
      `TRUNCATE admin_users, login_attempts, anmelde_sperren, token_blacklist, active_sessions
         RESTART IDENTITY CASCADE`
    );
    const res = await request(app)
      .post('/api/auth/setup')
      .send({ username: 'chefin', password: PASSWORT, email: 'chefin@firma.test' });
    expect(res.status).toBe(201);
  });

  afterEach(() => {
    delete process.env.ARASUL_ZUGANG;
  });

  afterAll(async () => {
    // Protokollzeilen laufen nach der Antwort.
    await new Promise(r => setTimeout(r, 200));
    await db.close();
  });

  test('ohne zweiten Faktor meldet man sich an wie immer', async () => {
    const res = await anmelden({ username: 'chefin', password: PASSWORT });
    expect(res.status).toBe(200);
    token = res.body.token;
    browser = geraeteCookie(res);
    const lage = await mit(request(app).get('/api/auth/zweiter-faktor'));
    expect(lage.body.data).toMatchObject({ aktiv: false, codesUebrig: 0 });
  });

  test('Fehlversuche einer fremden Adresse sperren nur diese Adresse', async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await anmelden({ username: 'chefin', password: 'geraten' }, { ip: FREMD });
      expect(res.status).toBe(401);
    }
    const fremd = await anmelden({ username: 'chefin', password: PASSWORT }, { ip: FREMD });
    expect(fremd.status).toBe(403);
    expect(fremd.body.error.code).toBe('ACCOUNT_LOCKED');
    // Mit der E-Mail-Adresse ist es dasselbe Konto.
    const mail = await anmelden(
      { username: 'chefin@firma.test', password: PASSWORT },
      { ip: FREMD }
    );
    expect(mail.status).toBe(403);

    const inhaber = await anmelden({ username: 'chefin', password: PASSWORT });
    expect(inhaber.status).toBe(200);
  });

  test('der bekannte Browser kommt auch hinter der gesperrten Adresse herein', async () => {
    const res = await anmelden(
      { username: 'chefin', password: PASSWORT },
      { ip: FREMD, cookie: browser }
    );
    expect(res.status).toBe(200);
    // Ein veraenderter Wert zaehlt nicht.
    const falsch = await anmelden(
      { username: 'chefin', password: PASSWORT },
      { ip: FREMD, cookie: `${browser}0` }
    );
    expect(falsch.status).toBe(403);
  });

  test('gleichzeitige Versuche kommen nicht an der Grenze vorbei', async () => {
    const alle = await Promise.all(
      Array.from({ length: 12 }, () =>
        anmelden({ username: 'chefin', password: 'geraten' }, { ip: '203.0.113.9' })
      )
    );
    expect(alle.filter(r => r.status === 401)).toHaveLength(5);
    expect(alle.filter(r => r.status === 403)).toHaveLength(7);
  });

  test('die Sperre endet nach 15 Minuten', async () => {
    await db.query(`UPDATE anmelde_sperren SET zuletzt = NOW() - INTERVAL '16 minutes'`);
    const res = await anmelden({ username: 'chefin', password: PASSWORT }, { ip: FREMD });
    expect(res.status).toBe(200);
  });

  test('ein Konto, das es nicht gibt, antwortet wie eines, das es gibt', async () => {
    const name = `${'n'.repeat(55)}@f.test`;
    for (let i = 0; i < 5; i += 1) {
      const res = await anmelden({ username: name, password: 'geraten' }, { ip: FREMD });
      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Benutzername oder Passwort stimmt nicht.');
    }
    const res = await anmelden({ username: name, password: 'geraten' }, { ip: FREMD });
    expect(res.body.error.code).toBe('ACCOUNT_LOCKED');
  });

  test('einrichten verlangt das Passwort und gilt erst nach dem ersten Code', async () => {
    const ohne = await mit(request(app).post('/api/auth/zweiter-faktor/einrichten')).send({
      passwort: 'falsch',
    });
    expect(ohne.status).toBe(403);

    const res = await mit(request(app).post('/api/auth/zweiter-faktor/einrichten')).send({
      passwort: PASSWORT,
    });
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    geheimnis = res.body.data.geheimnis;
    expect(res.body.data.adresse).toContain(`secret=${geheimnis}`);

    expect((await anmelden({ username: 'chefin', password: PASSWORT })).status).toBe(200);
    const falsch = await mit(request(app).post('/api/auth/zweiter-faktor/aktivieren')).send({
      einmalcode: falscherCode(),
    });
    expect(falsch.status).toBe(403);
    expect(falsch.body.error.code).toBe('ZWEITER_FAKTOR_FALSCH');
  });

  test('der erste Code schaltet ein und beendet die anderen Sitzungen', async () => {
    const andere = (await anmelden({ username: 'chefin', password: PASSWORT })).body.token;
    const code = totp.codeFuer(geheimnis, totp.zaehlerJetzt());
    const res = await mit(request(app).post('/api/auth/zweiter-faktor/aktivieren')).send({
      einmalcode: code,
    });
    expect(res.status).toBe(200);
    codes = res.body.data.codes;
    alterBrowser = browser;
    browser = geraeteCookie(res);
    expect(new Set(codes).size).toBe(10);

    expect((await mit(request(app).get('/api/auth/me'), andere)).status).toBe(401);
    expect((await mit(request(app).get('/api/auth/me'))).status).toBe(200);

    // Derselbe Code gilt kein zweites Mal, auch nicht bei der Anmeldung.
    const nochmal = await anmelden({ username: 'chefin', password: PASSWORT, einmalcode: code });
    expect(nochmal.body.error.code).toBe('ZWEITER_FAKTOR_FALSCH');
    const wieder = await mit(request(app).post('/api/auth/zweiter-faktor/einrichten')).send({
      passwort: PASSWORT,
    });
    expect(wieder.status).toBe(409);
  });

  test('ohne Code kommt niemand hinein, mit Code schon, und der nur einmal', async () => {
    const ohne = await anmelden({ username: 'chefin', password: PASSWORT });
    expect(ohne.status).toBe(401);
    expect(ohne.body.error.code).toBe('ZWEITER_FAKTOR_NOETIG');
    expect(ohne.headers['set-cookie']).toBeUndefined();
    // Auch der bekannte Browser ersetzt den Code nicht.
    const bekannt = await anmelden({ username: 'chefin', password: PASSWORT }, { cookie: browser });
    expect(bekannt.body.error.code).toBe('ZWEITER_FAKTOR_NOETIG');
    // Ein falsches Passwort verraet nicht, dass es einen Code gaebe.
    const falsch = await anmelden({ username: 'chefin', password: 'geraten', einmalcode: '1' });
    expect(falsch.body.error.code).toBe('UNAUTHORIZED');

    const code = await frischerCode();
    const zugleich = await Promise.all(
      [1, 2, 3].map(() => anmelden({ username: 'chefin', password: PASSWORT, einmalcode: code }))
    );
    expect(zugleich.filter(r => r.status === 200)).toHaveLength(1);
    token = zugleich.find(r => r.status === 200).body.token;
  });

  test('ein Wiederherstellungscode gilt einmal, auch gross geschrieben', async () => {
    const einmalcode = codes[0].toUpperCase();
    const res = await anmelden({ username: 'chefin', password: PASSWORT, einmalcode });
    expect(res.status).toBe(200);
    const nochmal = await anmelden({ username: 'chefin', password: PASSWORT, einmalcode });
    expect(nochmal.status).toBe(401);
    const lage = await mit(request(app).get('/api/auth/zweiter-faktor'));
    expect(lage.body.data).toMatchObject({ aktiv: true, codesUebrig: 9 });
  });

  test('falsche Codes vieler Adressen bremsen nur unbekannte Herkuenfte', async () => {
    await db.query('DELETE FROM anmelde_sperren');
    const rate = i =>
      anmelden(
        { username: 'chefin', password: PASSWORT, einmalcode: falscherCode() },
        { ip: `203.0.113.${100 + i}` }
      );
    for (let i = 0; i < 10; i += 1) {
      expect((await rate(i)).body.error.code).toBe('ZWEITER_FAKTOR_FALSCH');
    }
    expect((await rate(11)).body.error.code).toBe('ZWEITER_FAKTOR_GEBREMST');

    // Ein Cookie von vor dem Einschalten hat nie einen Code gezeigt.
    const alt = await anmelden(
      { username: 'chefin', password: PASSWORT, einmalcode: await frischerCode() },
      { cookie: alterBrowser }
    );
    expect(alt.body.error.code).toBe('ZWEITER_FAKTOR_GEBREMST');

    const bekannt = await anmelden(
      { username: 'chefin', password: PASSWORT, einmalcode: await frischerCode() },
      { cookie: browser }
    );
    expect(bekannt.status).toBe(200);
    const mitNotcode = await anmelden(
      { username: 'chefin', password: PASSWORT, einmalcode: codes[1] },
      { ip: '203.0.113.200' }
    );
    expect(mitNotcode.status).toBe(200);
    await db.query('DELETE FROM anmelde_sperren');
  });

  test('Geheimnis und Codes stehen nirgends im Klartext', async () => {
    await new Promise(r => setTimeout(r, 200));
    const { rows } = await db.query(
      `SELECT (SELECT string_agg(z::text, ' ') FROM zweiter_faktor z) AS zf,
              (SELECT string_agg(c::text, ' ') FROM zweiter_faktor_codes c) AS codes,
              (SELECT string_agg(request_payload::text, ' ') FROM api_audit_logs
                WHERE target_endpoint LIKE '/api/auth/%') AS anfragen,
              (SELECT string_agg(details::text, ' ') FROM audit_logs) AS ereignisse`
    );
    const alles = Object.values(rows[0]).join(' ');
    expect(rows[0].anfragen).toContain('einmalcode');
    expect(alles).not.toContain(geheimnis);
    expect(alles).not.toContain(Buffer.from(geheimnis).toString('hex'));
    for (const code of codes) {
      expect(alles.toLowerCase()).not.toContain(code);
    }
    expect(rows[0].anfragen).not.toMatch(/"einmalcode": ?"\d/);
  });

  test('neue Codes ersetzen die alten', async () => {
    const res = await mit(request(app).post('/api/auth/zweiter-faktor/codes')).send({
      passwort: PASSWORT,
      einmalcode: await frischerCode(),
    });
    expect(res.status).toBe(200);
    const alt = await anmelden({ username: 'chefin', password: PASSWORT, einmalcode: codes[2] });
    expect(alt.status).toBe(401);
    codes = res.body.data.codes;
  });

  test('ein Ausweis arbeitet mit zweitem Faktor weiter', async () => {
    const neu = await mit(request(app).post('/api/ausweise')).send({ name: 'Laptop' });
    expect(neu.status).toBe(201);
    const probe = await mit(request(app).get('/api/auth/session'), neu.body.data.ausweis);
    expect(probe.body).toMatchObject({ authenticated: true });
  });

  test('ausschalten verlangt Passwort und Code', async () => {
    const ohne = await mit(request(app).post('/api/auth/zweiter-faktor/aus')).send({
      passwort: PASSWORT,
      einmalcode: falscherCode(),
    });
    expect(ohne.status).toBe(403);
    const res = await mit(request(app).post('/api/auth/zweiter-faktor/aus')).send({
      passwort: PASSWORT,
      einmalcode: codes[0],
    });
    expect(res.status).toBe(200);
    expect((await anmelden({ username: 'chefin', password: PASSWORT })).status).toBe(200);
    expect((await db.query('SELECT 1 FROM zweiter_faktor_codes')).rows).toHaveLength(0);
  });

  test('am Server ausgeschaltet kommt man wieder ohne Code hinein', async () => {
    const { schalteAusAmGeraet } = require('../../src/services/auth/zweiterFaktor');
    const neu = await mit(request(app).post('/api/auth/zweiter-faktor/einrichten')).send({
      passwort: PASSWORT,
    });
    geheimnis = neu.body.data.geheimnis;
    await mit(request(app).post('/api/auth/zweiter-faktor/aktivieren')).send({
      einmalcode: totp.codeFuer(geheimnis, totp.zaehlerJetzt()),
    });
    expect((await anmelden({ username: 'chefin', password: PASSWORT })).status).toBe(401);
    expect(await schalteAusAmGeraet('chefin')).toMatchObject({ username: 'chefin', warAn: true });
    const res = await anmelden({ username: 'chefin', password: PASSWORT });
    expect(res.status).toBe(200);
    token = res.body.token;
    await expect(schalteAusAmGeraet('niemand')).rejects.toThrow('gibt es nicht');
  });

  test('oeffentlich: mit dem Startpasswort geht nur der Wechsel', async () => {
    const neu = await mit(request(app).post('/api/benutzer')).send({
      vorname: 'Mia',
      nachname: 'Muster',
      email: 'mia@firma.test',
      verwaltung: true,
    });
    expect(neu.status).toBe(201);
    const start = neu.body.startpasswort;
    const mia = async password =>
      (await anmelden({ username: 'mia@firma.test', password })).body.token;

    // Ausserhalb des oeffentlichen Betriebs aendert sich nichts.
    let t = await mia(start);
    expect((await mit(request(app).get('/api/benutzer'), t)).status).toBe(200);

    process.env.ARASUL_ZUGANG = 'oeffentlich';
    t = await mia(start);
    const zu = await mit(request(app).get('/api/benutzer'), t);
    expect(zu.status).toBe(403);
    expect(zu.body.error.code).toBe('PASSWORT_WECHSEL_NOETIG');
    expect((await mit(request(app).post('/api/ausweise'), t).send({ name: 'x' })).status).toBe(403);
    expect((await mit(request(app).get('/api/auth/verify'), t)).status).toBe(401);
    expect((await mit(request(app).get('/api/auth/me/'), t)).status).toBe(403);
    expect((await mit(request(app).get('/api/auth/me'), t)).status).toBe(200);
    const probe = await mit(request(app).get('/api/auth/session'), t);
    expect(probe.body.user.passwortWechselNoetig).toBe(true);

    const wechsel = await mit(request(app).post('/api/auth/change-password'), t).send({
      currentPassword: start,
      newPassword: 'Eigenes-Passwort-7',
    });
    expect(wechsel.status).toBe(200);
    // Mia verwaltet mit: nach dem Passwort ist der zweite Faktor dran (J71).
    t = await mia('Eigenes-Passwort-7');
    const danach = await mit(request(app).get('/api/benutzer'), t);
    expect(danach.body.error?.code).toBe('ZWEITER_FAKTOR_PFLICHT');
    delete process.env.ARASUL_ZUGANG;
    expect((await mit(request(app).get('/api/benutzer'), t)).status).toBe(200);
  });

  test('oeffentlich: ein Administrator ohne zweiten Faktor kommt nur bis zur Einrichtung', async () => {
    const wer = { username: 'mia@firma.test', password: 'Eigenes-Passwort-7' };
    process.env.ARASUL_ZUGANG = 'oeffentlich';
    const login = await anmelden(wer);
    expect(login.status).toBe(200);
    expect(login.body.user.zweiterFaktorNoetig).toBe(true);
    const t = login.body.token;

    for (const weg of ['/api/benutzer', '/api/profil/bild', '/api/ausweise', '/api/auth/me/']) {
      const zu = await mit(request(app).get(weg), t);
      expect([weg, zu.status, zu.body.error?.code]).toEqual([weg, 403, 'ZWEITER_FAKTOR_PFLICHT']);
    }
    expect((await mit(request(app).get('/api/auth/verify'), t)).status).toBe(401);
    expect(
      (await mit(request(app).post('/api/auth/zweiter-faktor/codes'), t).send({})).body.error.code
    ).toBe('ZWEITER_FAKTOR_PFLICHT');
    const probe = await mit(request(app).get('/api/auth/session'), t);
    expect(probe.body.user.zweiterFaktorNoetig).toBe(true);
    const lage = await mit(request(app).get('/api/auth/zweiter-faktor'), t);
    expect(lage.body.data).toMatchObject({ aktiv: false, pflicht: true });

    const neu = await mit(request(app).post('/api/auth/zweiter-faktor/einrichten'), t).send({
      passwort: wer.password,
    });
    expect(neu.status).toBe(200);
    const g = neu.body.data.geheimnis;
    const ein = await mit(request(app).post('/api/auth/zweiter-faktor/aktivieren'), t).send({
      einmalcode: totp.codeFuer(g, totp.zaehlerJetzt()),
    });
    expect(ein.status).toBe(200);

    // Sofort offen, in derselben Sitzung.
    expect((await mit(request(app).get('/api/benutzer'), t)).status).toBe(200);
    expect((await mit(request(app).get('/api/auth/verify'), t)).status).toBe(200);

    // Ausschalten geht (neues Telefon) und fuehrt zurueck zur Einrichtung.
    const aus = await mit(request(app).post('/api/auth/zweiter-faktor/aus'), t).send({
      passwort: wer.password,
      einmalcode: ein.body.data.codes[0],
    });
    expect(aus.status).toBe(200);
    expect((await mit(request(app).get('/api/benutzer'), t)).body.error?.code).toBe(
      'ZWEITER_FAKTOR_PFLICHT'
    );
  });

  test('oeffentlich: ein Mitarbeiter braucht keinen zweiten Faktor, bis er verwaltet', async () => {
    const { clearUserCache } = require('../../src/middleware/auth');
    const rolle = async r => {
      await db.query(`UPDATE admin_users SET role = $1 WHERE username = 'mia@firma.test'`, [r]);
      clearUserCache();
    };
    process.env.ARASUL_ZUGANG = 'oeffentlich';
    await rolle('mitarbeiter');
    const login = await anmelden({ username: 'mia@firma.test', password: 'Eigenes-Passwort-7' });
    expect(login.body.user.zweiterFaktorNoetig).toBe(false);
    expect((await mit(request(app).get('/api/ausweise'), login.body.token)).status).toBe(200);
    // Die Forward-Auth vor den Seiten der Verwaltung laesst ihn nicht durch (J77).
    expect((await mit(request(app).get('/api/auth/verify'), login.body.token)).status).toBe(403);
    await rolle('admin');
    expect((await mit(request(app).get('/api/ausweise'), login.body.token)).status).toBe(403);
  });

  test('oeffentlich: das erste Konto entsteht nicht im Browser', async () => {
    process.env.ARASUL_ZUGANG = 'oeffentlich';
    const res = await request(app)
      .post('/api/auth/setup')
      .send({ username: 'fremd', password: PASSWORT });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EINRICHTUNG_GESPERRT');
    const lage = await request(app).get('/api/auth/needs-setup');
    expect(lage.body).toMatchObject({ needsSetup: false });
    expect(lage.body).not.toHaveProperty('einrichtungGesperrt');
  });

  test('einrichten darf nur die Verwaltung', async () => {
    await db.query(`UPDATE admin_users SET role = 'mitarbeiter' WHERE username = 'mia@firma.test'`);
    const login = await anmelden({ username: 'mia@firma.test', password: 'Eigenes-Passwort-7' });
    require('../../src/middleware/auth').clearUserCache();
    const res = await mit(
      request(app).post('/api/auth/zweiter-faktor/einrichten'),
      login.body.token
    ).send({ passwort: 'Eigenes-Passwort-7' });
    expect(res.status).toBe(403);
  });
});
