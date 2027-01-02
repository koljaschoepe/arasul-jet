/**
 * `./arasul zugang pruefen` (J78), gegen ein ECHTES Postgres: wer vor dem Oeffnen
 * noch ein Startpasswort oder keinen zweiten Faktor hat. Die Abfrage kommt aus dem
 * Skript selbst; ein falsches `docker` druckt sie, statt sie auszufuehren.
 *
 * Aufruf und Warnung wie in `anmeldungProfilPersonen.test.js`: die Reihe LEERT
 * `admin_users`. Nur gegen eine Wegwerf-Datenbank.
 */
const { spawnSync } = require('child_process');
const path = require('path');
const { Client } = require('pg');

const URL_TEST = process.env.ARASUL_PG_TEST_URL;
const beschreibe = URL_TEST ? describe : describe.skip;
jest.setTimeout(60000);

const SKRIPT = path.resolve(__dirname, '../../../../arasul');

function abfrage(art) {
  const { stdout } = spawnSync(
    'bash',
    [
      '-c',
      `eval "$(sed -n '/^zugang_personen()/,/^}/p' "$1")"
       docker() { printf '%s' "\${@: -1}"; }
       zugang_personen "$2"`,
      'bash',
      SKRIPT,
      art,
    ],
    { encoding: 'utf8' }
  );
  expect(stdout).toContain('admin_users');
  return stdout;
}

beschreibe('zugang pruefen gegen echtes Postgres', () => {
  let client;
  const frage = async art => Object.values((await client.query(abfrage(art))).rows[0])[0];
  const person = async (name, { rolle = 'mitarbeiter', start = false, aktiv = true } = {}) =>
    (
      await client.query(
        `INSERT INTO admin_users (username, password_hash, email, role, is_active, passwort_vom_admin)
         VALUES ($1, 'x', $2, $3, $4, $5) RETURNING id`,
        [name, `${name}@firma.de`, rolle, aktiv, start]
      )
    ).rows[0].id;
  const faktor = (id, aktiv) =>
    client.query(
      `INSERT INTO zweiter_faktor (user_id, geheimnis, aktiv_seit) VALUES ($1, 'x', $2)`,
      [id, aktiv ? new Date() : null]
    );

  beforeAll(async () => {
    client = new Client({ connectionString: URL_TEST });
    await client.connect();
  });
  beforeEach(() => client.query('TRUNCATE admin_users RESTART IDENTITY CASCADE'));
  afterAll(() => client.end());

  test('ohne ein Konto', async () => {
    expect(await frage('json')).toEqual({
      version: 1,
      konten: 0,
      startpasswort: [],
      administratoren: [],
      ohne_zweiten_faktor: [],
      oeffentlich_moeglich: false,
    });
    expect(await frage('text')).toBe('0\n\n');
  });

  test('nennt Personen, nicht Zahlen; gesperrte Konten zaehlen nicht', async () => {
    await faktor(await person('fertig', { rolle: 'admin' }), true);
    await faktor(await person('angefangen', { rolle: 'admin' }), false);
    await person('chefin', { rolle: 'admin' });
    await person('petra', { start: true });
    await person('weg', { rolle: 'admin', start: true, aktiv: false });
    expect(await frage('json')).toEqual({
      version: 1,
      konten: 5,
      startpasswort: ['petra'],
      administratoren: ['angefangen', 'chefin', 'fertig'],
      ohne_zweiten_faktor: ['angefangen', 'chefin'],
      oeffentlich_moeglich: false,
    });
    expect(await frage('text')).toBe('5\npetra\nangefangen, chefin');

    await client.query(
      "UPDATE admin_users SET passwort_vom_admin = false WHERE username = 'petra'"
    );
    expect((await frage('json')).oeffentlich_moeglich).toBe(true);
    expect(await frage('text')).toBe('5\n\nangefangen, chefin');
  });
});
