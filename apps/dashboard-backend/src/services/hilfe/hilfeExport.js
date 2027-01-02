/**
 * Der Export fuer die Hilfe (J85, 02.01.2027).
 *
 * Eine Firma schickt uns diese Datei, ohne hineinzusehen. Darin steht deshalb
 * nur, was `wert.js` zulaesst: feste Saetze, Zahlen, Zeitpunkte, Fassungen und
 * Woerter aus festen Listen. Keine Protokollzeile, kein Name, keine Adresse,
 * kein Wert einer Einstellung.
 *
 * EIN ERZEUGER FUER BEIDE WEGE: die Oberflaeche (`GET /api/ops/hilfe-export`)
 * und `scripts/util/export-support-logs.sh` am Geraet (`cli/hilfeExport.js`),
 * auch wenn die Oberflaeche steht. Es ist eine Textdatei und kein Archiv: was
 * die Oberflaeche zeigt, IST die Datei.
 *
 * Jeder Abschnitt fuer sich: ein Geraet, das Hilfe braucht, hat meistens etwas,
 * das nicht antwortet.
 */

const os = require('os');
const { zahl, zeit, fassung, ausListe, zeile, geprueft } = require('./wert');
const { auswerten, meldungen, kennzeichenTexte, meldungsTexte } = require('./protokollzeichen');
const { entflechter } = require('../../utils/dockerAusgabe');
const { lokaleKiAn } = require('../../utils/bausteine');
const logger = require('../../utils/logger');

const TAGE = 3;
const ZEILEN_JE_DIENST = 2000;
const FRIST_MS = Number(process.env.HILFE_EXPORT_FRIST_MS) || 15_000;

/** Die Container der Plattform. Jeder andere ist eine App oder fremd und bleibt ohne Namen. */
const DIENSTE = [
  'postgres-db',
  'docker-proxy',
  'reverse-proxy',
  'dashboard-backend',
  'dashboard-frontend',
  'egress-proxy',
  'llm-service',
  'embedding-service',
  'document-indexer',
  'metrics-collector',
  'self-healing-agent',
  'backup-service',
  'firmenordner',
  'terminal',
  'cloudflared',
];

const ENTHAELT = [
  'Fassung, Gerätetyp, Speicher, Auslastung und Temperatur',
  'Zustand der Dienste: läuft oder nicht, Neustarts, letzter Fehlercode',
  'Wie oft Dienste Fehler melden und welche bekannte Ursache dahintersteckt',
  'Ereignisse der Selbstheilung, Sicherungen und Aktualisierungen mit Zeitpunkt und Ergebnis',
  'Anzahl der Apps, ihrer Flow-Läufe und der Personen, ohne Namen',
];
const ENTHAELT_NICHT = [
  'Passwörter, Schlüssel und Werte aus den Einstellungen',
  'Namen, E-Mail-Adressen und Anmeldenamen von Personen',
  'Name der Firma, Gerätename und Adressen im Netz',
  'Inhalte und Namen aus Apps, Flows und dem Firmenordner',
  'Zeilen aus den Protokollen',
];

const EREIGNISSE = [
  'cpu_overload', 'critical_event', 'database_init', 'database_migration', 'db_bloat', 'db_connections', 'db_xid_wraparound',
  'disk_critical', 'domain_cert', 'engine_started', 'engine_stopped', 'gpu_error_detected',
  'gpu_overload', 'gpu_recovery_failed', 'gpu_recovery_success', 'manual_restart', 'memory_trend',
  'metrics_recovery', 'post_reboot_validation', 'ram_overload', 'reboot_safety_check_failed', 'schema_upgrade', 'service_escalation',
  'service_recovery_failed', 'service_recovery_verified', 'service_replacement_detected',
  'service_restart', 'service_restart_rate_limited', 'service_stop_start',
  'storage_wear_critical', 'storage_wear_warning', 'system_reboot', 'system_reboot_abgebrochen',
  'system_reboot_gescheitert', 'system_reboot_unterdrueckt', 'tailscale_disconnected',
  'tailscale_reconnected', 'thermal_critical', 'thermal_emergency', 'thermal_warning',
  'tls_cert_renewal',
]; // prettier-ignore

const ZUSTAND = {
  running: 'läuft',
  exited: 'beendet',
  restarting: 'startet immer wieder neu',
  created: 'angelegt, nicht gestartet',
  paused: 'angehalten',
  dead: 'tot',
  removing: 'wird entfernt',
};
const GESUNDHEIT = { healthy: 'gesund', unhealthy: 'krank', starting: 'fährt hoch' };
const LAUF = [
  'laeuft',
  'wartend',
  'nicht_uebergeben',
  'fertig',
  'fehler',
  'abgebrochen',
  'abgelaufen',
  'verfallen',
];
const AKTUALISIERUNG = ['validated', 'in_progress', 'completed', 'failed', 'rolled_back'];
const SICHERUNG = ['completed', 'partial_failure', 'failed', 'missing', 'unknown', 'ok', 'success'];
const PROBE = ['ok', 'dry_run', 'failed', 'error', 'never_run', 'unknown'];
const FEHLERCODES = [
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'EACCES', 'ENOENT',
  'FRIST', '28P01', '42P01', '42703', '53300', '57P03',
]; // prettier-ignore

const GB = 1024 ** 3;

// Erst beim Gebrauch: `database.js` beendet den Prozess ohne Passwort.
const abfrage = async (sql, werte) => (await require('../../database').query(sql, werte)).rows;
const docker = () => require('../core/docker').docker;

async function geraet() {
  const { detectDevice } = require('../../utils/hardware');
  const g = await detectDevice();
  return [
    zeile`Fassung: ${fassung(process.env.SYSTEM_VERSION)}`,
    // `name` ist ein fester Text aus hardware.js, der Typ seine Kennung.
    zeile`Typ: ${ausListe(g.type, GERAETE)}, ${zahl(g.cpuCores)} Kerne, ${zahl(g.totalMemoryGB)} GB Arbeitsspeicher`,
    zeile`Prozessor: ${ausListe(os.arch(), ['arm64', 'x64'])}`,
    zeile`Läuft seit ${zahl(os.uptime() / 3600)} Stunden, Last ${zahl(os.loadavg()[0], 1)} ${zahl(os.loadavg()[1], 1)} ${zahl(os.loadavg()[2], 1)}`,
    zeile`Arbeitsspeicher frei: ${zahl(os.freemem() / GB, 1)} GB`,
    zeile`Lokale KI: ${ausListe(lokaleKiAn(), { true: 'ja', false: 'nein' })}`,
  ];
}
const GERAETE = {
  generic: 'Server',
  dgx_spark: 'NVIDIA DGX Spark',
  thor_128gb: 'NVIDIA Thor 128 GB',
  jetson_agx_orin_64gb: 'NVIDIA Jetson AGX Orin 64 GB',
  jetson_agx_orin_32gb: 'NVIDIA Jetson AGX Orin 32 GB',
  jetson_orin_nx: 'NVIDIA Jetson Orin NX',
  jetson_orin_nano: 'NVIDIA Jetson Orin Nano',
  jetson_generic: 'NVIDIA Jetson',
};

async function messwerte() {
  const [m = {}] = await abfrage(`
    SELECT (SELECT value FROM metrics_cpu ORDER BY timestamp DESC LIMIT 1) AS cpu,
           (SELECT value FROM metrics_ram ORDER BY timestamp DESC LIMIT 1) AS ram,
           (SELECT value FROM metrics_gpu ORDER BY timestamp DESC LIMIT 1) AS gpu,
           (SELECT value FROM metrics_temperature ORDER BY timestamp DESC LIMIT 1) AS temperatur,
           d.percent AS platte, d.free AS frei, d.timestamp AS gemessen
      FROM (SELECT 1) AS eins
      LEFT JOIN LATERAL (SELECT percent, free, timestamp FROM metrics_disk
                          ORDER BY timestamp DESC LIMIT 1) AS d ON true`);
  return [
    zeile`Gemessen: ${zeit(m.gemessen)}`,
    zeile`Prozessor ${zahl(m.cpu)} %, Arbeitsspeicher ${zahl(m.ram)} %, Grafikeinheit ${zahl(m.gpu)} %, Temperatur ${zahl(m.temperatur)} °C`,
    zeile`Festplatte ${zahl(m.platte)} % belegt, ${zahl(m.frei === null || m.frei === undefined ? null : m.frei / GB)} GB frei`,
  ];
}

/** Welcher Dienst ist das? `null` fuer alles, was nicht zur Plattform gehoert. */
function dienstVon(eintrag) {
  const praefix = process.env.CONTAINER_PREFIX || '';
  const name = String(eintrag.Names?.[0] || '').replace(/^\//, '');
  return eintrag.Labels?.['arasul.app']
    ? null
    : DIENSTE.find(d => name === `${praefix}${d}`) || null;
}

async function befund(eintrag) {
  const info = await docker().getContainer(eintrag.Id).inspect();
  const s = info.State || {};
  return zeile`${ausListe(s.Status, ZUSTAND)}, ${ausListe(s.Health?.Status, GESUNDHEIT, 'ohne Prüfung')}, Neustarts ${zahl(info.RestartCount)}, seit ${zeit(s.StartedAt)}, Fehlercode ${zahl(s.ExitCode)}, Speicher ausgegangen: ${ausListe(s.OOMKilled, { true: 'ja', false: 'nein' }, 'unbekannt')}`;
}

async function dienste() {
  const version = await docker().version();
  const liste = await docker().listContainers({ all: true });
  const zeilen = [zeile`Docker ${fassung(version.Version)}`];
  for (const dienst of DIENSTE) {
    const eintrag = liste.find(c => dienstVon(c) === dienst);
    zeilen.push(
      eintrag
        ? zeile`${ausListe(dienst, DIENSTE)}: ${await befund(eintrag)}`
        : zeile`${ausListe(dienst, DIENSTE)}: nicht vorhanden`
    );
  }
  const apps = liste.filter(c => c.Labels?.['arasul.app']);
  for (const [i, c] of apps.entries()) {
    zeilen.push(
      zeile`App ${zahl(i + 1)} (${ausListe(c.Labels['arasul.stand'], ['test', 'live'])}): ${await befund(c)}`
    );
  }
  const fremde = liste.filter(c => !dienstVon(c) && !c.Labels?.['arasul.app']);
  zeilen.push(zeile`Weitere, nicht von Arasul: ${zahl(fremde.length)}`);
  return zeilen;
}

async function protokollzeilen(eintrag) {
  const roh = await docker()
    .getContainer(eintrag.Id)
    .logs({
      stdout: true,
      stderr: true,
      timestamps: true,
      tail: ZEILEN_JE_DIENST,
      since: Math.floor(Date.now() / 1000) - TAGE * 86_400,
    });
  const strom = entflechter({ grenze: 4 * 1024 * 1024 });
  strom.schreibe(roh);
  return strom
    .text()
    .split('\n')
    .filter(Boolean)
    .map(text => ({
      zeitpunkt: text.slice(0, text.indexOf(' ')),
      text: text.slice(text.indexOf(' ') + 1),
    }));
}

/** Gezaehltes aus `protokollzeichen.js`; `feste` sind die Texte, die es dort geben kann. */
function aufzaehlen(tafel, feste) {
  return [...tafel]
    .sort(([, a], [, b]) => b.anzahl - a.anzahl)
    .slice(0, 25)
    .map(
      ([t, { anzahl, zuletzt }]) =>
        zeile`  ${zahl(anzahl)} mal, zuletzt ${zeit(zuletzt)}: ${ausListe(t, feste)}`
    );
}

async function protokolle() {
  const liste = await docker().listContainers({ all: true });
  const zeilen = [
    zeile`Gezählt über ${zahl(TAGE)} Tage, höchstens ${zahl(ZEILEN_JE_DIENST)} Zeilen je Dienst.`,
  ];
  const je = await Promise.all(
    DIENSTE.map(dienst => {
      const eintrag = liste.find(c => dienstVon(c) === dienst);
      // Ein Dienst ohne lesbares Protokoll nimmt den anderen nicht die Zahlen.
      return eintrag ? protokollzeilen(eintrag).catch(() => null) : undefined;
    })
  );
  DIENSTE.forEach((dienst, i) => {
    if (je[i] === undefined) {
      return;
    }
    if (je[i] === null) {
      zeilen.push(zeile`${ausListe(dienst, DIENSTE)}: nicht lesbar`);
      return;
    }
    const a = auswerten(je[i]);
    zeilen.push(
      zeile`${ausListe(dienst, DIENSTE)}: ${zahl(je[i].length)} Zeilen, ${zahl(a.fehler)} Fehler, ${zahl(a.warnungen)} Warnungen`,
      ...aufzaehlen(a.kennzeichen, kennzeichenTexte()),
      ...(dienst === 'dashboard-backend' ? aufzaehlen(meldungen(je[i]), meldungsTexte()) : [])
    );
  });
  return zeilen;
}

async function datenbank() {
  const [d] = await abfrage(`
    SELECT (SELECT count(*) FROM schema_migrations) AS schritte,
           (SELECT max(version) FROM schema_migrations) AS stand,
           (SELECT count(*) FROM schema_migrations WHERE success IS FALSE) AS gescheitert,
           pg_database_size(current_database()) AS groesse,
           (SELECT count(*) FROM pg_stat_activity) AS verbindungen`);
  return [
    zeile`Stand ${zahl(d.stand)}, ${zahl(d.schritte)} Schritte, davon gescheitert ${zahl(d.gescheitert)}`,
    zeile`Größe ${zahl(d.groesse / 1024 ** 2)} MB, ${zahl(d.verbindungen)} Verbindungen`,
  ];
}

async function selbstheilung() {
  const zeilen = await abfrage(`
    SELECT event_type, service_name, severity, count(*) AS anzahl,
           count(*) FILTER (WHERE success IS FALSE) AS gescheitert, max(timestamp) AS zuletzt
      FROM self_healing_events
     WHERE timestamp > NOW() - INTERVAL '30 days'
     GROUP BY 1, 2, 3 ORDER BY zuletzt DESC LIMIT 60`);
  return zeilen.length === 0
    ? [zeile`Keine Ereignisse in 30 Tagen.`]
    : zeilen.map(
        e =>
          zeile`${ausListe(e.event_type, EREIGNISSE)}, ${ausListe(e.service_name, DIENSTE, 'ohne Dienst')}, ${ausListe(e.severity, ['INFO', 'WARNING', 'CRITICAL', 'EMERGENCY'])}: ${zahl(e.anzahl)} mal, davon gescheitert ${zahl(e.gescheitert)}, zuletzt ${zeit(e.zuletzt)}`
      );
}

async function sicherung() {
  const { readBackupReport, readRestoreDrillReport } = require('../betrieb/betriebsberichte');
  const [s, p] = await Promise.all([readBackupReport(), readRestoreDrillReport()]);
  return [
    zeile`Letzte Sicherung: ${ausListe(s.status, SICHERUNG)}, vor ${zahl(s.ageHours)} Stunden`,
    zeile`Wiederherstellungstest: ${ausListe(p.status, PROBE)}, vor ${zahl(p.ageDays)} Tagen`,
  ];
}

async function aktualisierungen() {
  const zeilen = await abfrage(
    'SELECT version_from, version_to, status, started_at FROM update_events ORDER BY started_at DESC LIMIT 10'
  );
  return zeilen.length === 0
    ? [zeile`Keine vermerkt.`]
    : zeilen.map(
        a =>
          zeile`${zeit(a.started_at)}: von ${fassung(a.version_from)} auf ${fassung(a.version_to)}, ${ausListe(a.status, AKTUALISIERUNG)}`
      );
}

async function benutzung() {
  const [n] = await abfrage(`
    SELECT (SELECT count(*) FROM apps) AS apps,
           (SELECT count(*) FROM app_staende WHERE stand = 'live') AS live,
           (SELECT count(*) FROM admin_users) AS personen`);
  const laeufe = await abfrage(`
    SELECT status, count(*) AS anzahl, max(created_at) AS zuletzt FROM flow_runs
     WHERE created_at > NOW() - INTERVAL '7 days' GROUP BY 1 ORDER BY 2 DESC LIMIT 20`);
  return [
    zeile`${zahl(n.apps)} Apps, davon live ${zahl(n.live)}; ${zahl(n.personen)} Personen`,
    ...laeufe.map(
      l =>
        zeile`Flow-Läufe in 7 Tagen, ${ausListe(l.status, LAUF)}: ${zahl(l.anzahl)}, zuletzt ${zeit(l.zuletzt)}`
    ),
  ];
}

const ABSCHNITTE = [
  ['Gerät', geraet],
  ['Messwerte', messwerte],
  ['Dienste', dienste],
  ['Meldungen der Dienste', protokolle],
  ['Datenbank', datenbank],
  ['Selbstheilung', selbstheilung],
  ['Sicherung', sicherung],
  ['Aktualisierungen', aktualisierungen],
  ['Benutzung', benutzung],
];

/** Ein Abschnitt, hoechstens `FRIST_MS` lang; scheitert er, steht das da. */
async function lese(titel, quelle) {
  let wecker;
  const frist = new Promise((_, ab) => {
    wecker = setTimeout(() => ab(Object.assign(new Error('Frist'), { code: 'FRIST' })), FRIST_MS);
  });
  try {
    return (await Promise.race([quelle(), frist])).map(geprueft);
  } catch (fehler) {
    logger.warn(`Export für die Hilfe, Abschnitt ${titel} nicht lesbar: ${fehler.message}`);
    return [
      geprueft(zeile`Nicht lesbar (${ausListe(fehler.code, FEHLERCODES, 'anderer Grund')}).`),
    ];
  } finally {
    clearTimeout(wecker);
  }
}

/**
 * @returns {Promise<{dateiname: string, text: string, enthaelt: string[], enthaeltNicht: string[]}>}
 */
async function erzeuge() {
  const jetzt = new Date();
  const inhalte = await Promise.all(ABSCHNITTE.map(([titel, quelle]) => lese(titel, quelle)));
  const text = [
    'Arasul: Export für die Hilfe',
    geprueft(zeile`Erstellt: ${zeit(jetzt)}`),
    '',
    'Darin steht:',
    ...ENTHAELT.map(s => `- ${s}`),
    '',
    'Nicht darin:',
    ...ENTHAELT_NICHT.map(s => `- ${s}`),
    ...ABSCHNITTE.flatMap(([titel], i) => ['', `== ${titel} ==`, ...inhalte[i]]),
    '',
  ].join('\n');
  return {
    dateiname: `arasul-hilfe-${jetzt.toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-')}.txt`,
    text,
    enthaelt: ENTHAELT,
    enthaeltNicht: ENTHAELT_NICHT,
  };
}

module.exports = { erzeuge, ENTHAELT, ENTHAELT_NICHT, DIENSTE, EREIGNISSE };
