/**
 * Der Export fuer die Hilfe (J85): an JEDER Stelle, aus der er liest, liegt ein
 * Marker, und keiner davon steht in der Datei. Dass die Marker wirklich gelesen
 * wurden, zeigen die Zaehler. Dasselbe an einem echten Geraet:
 * `scripts/test/hilfe-export-abnahme.sh`.
 */
const fs = require('fs');
const path = require('path');

const MARKER = {
  passwort: 'Gartentor-Passwort-77',
  schluessel: 'sk_live_MARKERschluessel0815',
  name: 'Annegret Zwiebelfisch',
  nachname: 'zwiebelfisch',
  mail: 'annegret@zwiebelfisch-kanzlei.example',
  inhalt: 'Kaufvertrag Muehlenstrasse 12',
  geraet: 'zwiebelfisch-server',
  adresse: '192.168.77.42',
};
const ALLE = Object.values(MARKER).join(' ');

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));
jest.mock('../../src/services/core/docker', () => ({
  docker: { version: jest.fn(), listContainers: jest.fn(), getContainer: jest.fn() },
}));
jest.mock('../../src/services/betrieb/betriebsberichte', () => ({
  readBackupReport: jest.fn(),
  readRestoreDrillReport: jest.fn(),
}));

const db = require('../../src/database');
const { docker } = require('../../src/services/core/docker');
const berichte = require('../../src/services/betrieb/betriebsberichte');
const {
  erzeuge,
  ENTHAELT,
  ENTHAELT_NICHT,
  EREIGNISSE,
} = require('../../src/services/hilfe/hilfeExport');
const { zeile, zahl, zeit, fassung, ausListe } = require('../../src/services/hilfe/wert');
const { vorlagenAus, meldungen } = require('../../src/services/hilfe/protokollzeichen');

const ZEIT = '2027-01-02T10:00:00.123456789Z';
const PROTOKOLL = [
  `[dashboard-backend] warn: Failed password change attempt for user: ${MARKER.name}`,
  `[dashboard-backend] error: Error generating token: ${ALLE}`,
  `ERROR: duplicate key value violates unique constraint Key (email)=(${MARKER.mail})`,
  `connect ECONNREFUSED ${MARKER.adresse}:5432 password=${MARKER.passwort}`,
  `Authorization: Bearer ${MARKER.schluessel}`,
  `{"titel":"${MARKER.inhalt}","von":"${MARKER.mail}"}`,
  ALLE,
]
  .map(z => `${ZEIT} ${z}\n`)
  .join('');

const container = (name, labels = {}) => ({ Id: name, Names: [`/${name}`], Labels: labels });

function ueberallMarker() {
  docker.version.mockResolvedValue({ Version: ALLE });
  docker.listContainers.mockResolvedValue([
    container('dashboard-backend'),
    container('postgres-db'),
    container(`app-${MARKER.nachname}-live`, {
      'arasul.app': MARKER.nachname,
      'arasul.stand': ALLE,
    }),
    container(MARKER.geraet),
  ]);
  docker.getContainer.mockImplementation(() => ({
    inspect: jest.fn().mockResolvedValue({
      RestartCount: 4,
      Config: { Env: [`JWT_SECRET=${MARKER.schluessel}`], Hostname: MARKER.geraet },
      State: {
        Status: ALLE,
        StartedAt: ALLE,
        ExitCode: ALLE,
        Error: ALLE,
        Health: { Status: ALLE },
      },
    }),
    logs: jest.fn().mockResolvedValue(Buffer.from(PROTOKOLL)),
  }));
  // Jede Spalte, die eine Abfrage nennen koennte, traegt Marker.
  const reihe = new Proxy({}, { get: (_, spalte) => (spalte === 'then' ? undefined : ALLE) });
  db.query.mockResolvedValue({ rows: [reihe] });
  berichte.readBackupReport.mockResolvedValue({ status: ALLE, ageHours: ALLE, reason: ALLE });
  berichte.readRestoreDrillReport.mockResolvedValue({ status: ALLE, ageDays: ALLE });
}

const ohneMarker = text => {
  for (const [art, marke] of Object.entries(MARKER)) {
    expect({ art, gefunden: text.toLowerCase().includes(marke.toLowerCase()) }).toEqual({
      art,
      gefunden: false,
    });
  }
};

const umgebung = { ...process.env };
beforeEach(() => {
  jest.clearAllMocks();
  process.env = { ...umgebung, SYSTEM_VERSION: ALLE, BUILD_HASH: ALLE, JETSON_PROFILE: ALLE };
  ueberallMarker();
});
afterAll(() => {
  process.env = umgebung;
});

test('Marker an jeder Quelle, keiner in der Datei', async () => {
  const { text, dateiname } = await erzeuge();
  ohneMarker(text + dateiname);
  // Gelesen hat er sie: gezaehlt, erkannt, und die eigene Meldung ohne ihren Wert.
  expect(text).toContain('postgres-db: 7 Zeilen');
  expect(text).toMatch(/1 mal, zuletzt 2027-01-02 10:00 UTC: Verbindung abgelehnt/);
  expect(text).toContain('Datenbank: Regel verletzt');
  expect(text).toMatch(/passwordService\.js:\d+ „Failed password change attempt for user: …“/);
  expect(text).toMatch(/jwt\.js:\d+ „Error generating token: …“/);
  expect(text).toContain('App 1 (anderes): anderes');
  expect(text).toContain('Weitere, nicht von Arasul: 1');
  expect(text).not.toContain('Nicht lesbar');
});

test('faellt eine Quelle aus, steht nur der Grund aus der Liste da', async () => {
  db.query.mockRejectedValue(Object.assign(new Error(ALLE), { code: 'ECONNREFUSED' }));
  docker.version.mockRejectedValue(Object.assign(new Error(ALLE), { code: ALLE }));
  docker.listContainers.mockRejectedValue(new Error(ALLE));
  const { text } = await erzeuge();
  ohneMarker(text);
  expect(text).toContain('== Datenbank ==\nNicht lesbar (ECONNREFUSED).');
  expect(text).toContain('== Dienste ==\nNicht lesbar (anderer Grund).');
  expect(text).toContain('== Gerät ==\nFassung: unbekannt');
});

test('echte Werte kommen an', async () => {
  process.env.SYSTEM_VERSION = '0.20.0';
  docker.version.mockResolvedValue({ Version: '29.1.3' });
  db.query.mockResolvedValue({ rows: [] });
  docker.getContainer.mockReturnValue({
    inspect: async () => ({
      RestartCount: 4,
      State: { Status: 'exited', StartedAt: ZEIT, ExitCode: 137, OOMKilled: true },
    }),
    logs: async () => Buffer.from(''),
  });
  berichte.readBackupReport.mockResolvedValue({ status: 'completed', ageHours: 5 });
  const { text } = await erzeuge();
  expect(text).toContain('Fassung: 0.20.0');
  expect(text).toContain('Docker 29.1.3');
  expect(text).toContain(
    'dashboard-backend: beendet, ohne Prüfung, Neustarts 4, seit 2027-01-02 10:00 UTC, Fehlercode 137, Speicher ausgegangen: ja'
  );
  expect(text).toContain('Letzte Sicherung: completed, vor 5 Stunden');
});

test('ein ungepruefter Wert kommt nicht in eine Zeile', () => {
  expect(() => zeile`Name: ${MARKER.name}`).toThrow('ungeprüfter Wert');
  expect(() => zeile`Name: ${{ toString: () => MARKER.name }}`).toThrow('ungeprüfter Wert');
  for (const w of [
    zahl(ALLE),
    zeit(ALLE),
    fassung(ALLE),
    fassung('20270102-zwiebel'),
    fassung(MARKER.adresse),
  ]) {
    expect(`${w}`).toBe('unbekannt');
  }
  expect(`${ausListe('constructor', ['a'])}`).toBe('anderes');
  expect(`${zahl(null)} ${zahl('')} ${zahl(0)}`).toBe('unbekannt unbekannt 0');
});

test('Meldungen: Werte werden zu Auslassungen, Unklares faellt weg', () => {
  const v = vorlagenAus(
    'logger.warn(`Flow "${a({ b: 1 })}" scheitert endgültig: ${e}`);\nlogger.error(`${x}`);',
    'x.js'
  );
  expect(v.map(({ text }) => text)).toEqual(['x.js:1 „Flow "…" scheitert endgültig: …“']);
  expect(meldungen([{ zeitpunkt: ZEIT, text: `[dashboard-backend] error: ${ALLE}` }]).size).toBe(0);
});

test('REMOTE_MAINTENANCE.md sagt genau, was drinsteht und was nicht', () => {
  const doku = fs.readFileSync(
    path.join(__dirname, '../../../../docs/ops/REMOTE_MAINTENANCE.md'),
    'utf8'
  );
  const liste = titel =>
    doku
      .split(`**${titel}**\n\n`)[1]
      .split('\n\n')[0]
      .split(/\n(?=- )/)
      .map(z => z.replace(/^- /, '').replace(/\s+/g, ' '));
  expect(liste('Darin steht:')).toEqual(ENTHAELT);
  expect(liste('Nicht darin:')).toEqual(ENTHAELT_NICHT);
});

test('die Liste kennt jedes Ereignis, das die Selbstheilung schreibt', () => {
  const ordner = path.join(__dirname, '../../../../services/self-healing-agent');
  const arten = fs
    .readdirSync(ordner)
    .filter(d => d.endsWith('.py') && !d.startsWith('test_'))
    .flatMap(d => {
      const text = fs.readFileSync(path.join(ordner, d), 'utf8');
      return [
        ...text.matchAll(/log_event\(\s*'([a-z_]+)'/g),
        ...text.matchAll(/INSERT INTO self_healing_events[^"]*""", \(\s*'([a-z_]+)'/g),
      ].map(t => t[1]);
    });
  expect(arten).toEqual(expect.arrayContaining(['service_restart', 'post_reboot_validation']));
  expect(arten.filter(a => !EREIGNISSE.includes(a))).toEqual([]);
});
