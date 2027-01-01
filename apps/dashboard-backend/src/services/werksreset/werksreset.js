/**
 * Werksreset, Plan 023 B5.
 *
 * Ein Gerät, das ausgeliefert und zurückgenommen wird, braucht einen Weg zurück
 * in den Zustand, in dem es das Haus verlassen hat. Bis heute gab es den nicht.
 *
 * Zwei Stufen, beide im laufenden Betrieb. Den dritten Weg, der vor Rueckgabe
 * oder Verkauf alles loescht, geht `weitergabe.js` (J81); was welcher Weg liegen
 * laesst, steht in `umfang.js`.
 *
 *   `inhalte`      Alles, was der Nutzer erzeugt hat, ist weg. Die Einrichtung
 *                  bleibt: Zugang, Flows, Einstellungen, Modelle.
 *   `auslieferung` Zusätzlich die ganze Einrichtung. Danach läuft beim nächsten
 *                  Aufruf wieder die Ersteinrichtung, so wie bei einem neuen Gerät.
 *
 * Drei Eigenschaften, auf die es ankommt:
 *
 * 1. Der Reset weiß, was er nicht kennt. `unbekannteTabellen()` vergleicht die
 *    Klassifikation in `tabellen.js` mit der Datenbank. Bleibt etwas übrig,
 *    verweigert er den Dienst. Ein unvollständiger Werksreset ist schlimmer als
 *    keiner, weil er Vollständigkeit behauptet.
 * 2. Er räumt in einer Transaktion. Entweder alle Tabellen oder keine.
 * 3. Die Reihenfolge ergibt sich, sie steht nicht im Code. Fremdschlüssel legen
 *    sie fest, und die kennt die Datenbank besser als eine gepflegte Liste.
 *    Deshalb: löschen, was geht, den Rest in der nächsten Runde. Wer in einer
 *    ganzen Runde nichts löschen kann, hat einen echten Fehler, keine
 *    Reihenfolgefrage.
 */

const fsp = require('fs').promises;
const path = require('path');
const os = require('os');
const db = require('../../database');
const logger = require('../../utils/logger');
const { escapeIdentifier } = require('../../utils/sqlIdentifier');
const { ValidationError, ConflictError, InternalError } = require('../../utils/errors');
const { INHALTE, AUSLIEFERUNG, MODELLE, alleBekanntenTabellen } = require('./tabellen');
const { bleibt } = require('./umfang');
const { lokaleKiAn } = require('../../utils/bausteine');
const systemSettingsService = require('../system-settings/systemSettingsService');
const { cacheService } = require('../core/cacheService');

const STUFEN = ['inhalte', 'auslieferung'];

/** Ordner, deren INHALT geleert wird. Der Ordner selbst bleibt, er ist ein Mountpunkt. */
const ORDNER = {
  // Die Bilder der Rueckmeldungen (J42, M7). Ihre Zeilen stehen bei den
  // INHALTEN, also gehen die Dateien mit derselben Stufe; bei `auslieferung`
  // leert der Ordner der Apps sie ohnehin noch einmal mit.
  inhalte: [
    [
      path.join(process.env.APPS_DIR || '/arasul/apps', '.rueckmeldungen'),
      'Bilder der Rückmeldungen',
    ],
  ],
  auslieferung: [
    [process.env.FLOWS_DIR || '/arasul/flows', 'Flow-Definitionen'],
    // Die Apps des Kunden (Phase C3). Ohne diese Zeile blieben ihre Dateien
    // liegen, waehrend die Zeilen in `apps` weg sind: ein Geraet, das sich
    // fuer frisch haelt und den Code des vorigen Kunden auf der Platte hat.
    [process.env.APPS_DIR || '/arasul/apps', 'Apps am Gerät'],
  ],
};

/** Tabellennamen `schema.tabelle` sicher in einen SQL-Bezeichner übersetzen. */
function alsBezeichner(name) {
  const teile = String(name).split('.');
  if (teile.length !== 2) {
    throw new ValidationError(`Tabellenname ohne Schema: ${name}`);
  }
  return `${escapeIdentifier(teile[0])}.${escapeIdentifier(teile[1])}`;
}

/** Die Tabellenliste für eine Stufe, aufsteigend sortiert. */
function tabellenFuer(stufe, modelleLoeschen = false) {
  if (!STUFEN.includes(stufe)) {
    throw new ValidationError(`Unbekannte Stufe: ${stufe}`);
  }
  const liste = [...INHALTE];
  if (stufe === 'auslieferung') {
    liste.push(...AUSLIEFERUNG);
  }
  if (modelleLoeschen) {
    liste.push(...MODELLE);
  }
  return liste
    .map(([name, zweck]) => ({ name, zweck }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Tabellen in der Datenbank, die in keinem der vier Töpfe stehen.
 * @returns {Promise<string[]>}
 */
async function unbekannteTabellen() {
  const { rows } = await db.query(
    `SELECT table_schema || '.' || table_name AS name
       FROM information_schema.tables
      WHERE table_schema IN ('public', 'arasul')
        AND table_type = 'BASE TABLE'`
  );
  const bekannt = alleBekanntenTabellen();
  return rows
    .map(r => r.name)
    .filter(name => !bekannt.has(name))
    .sort();
}

/** Der Name, den der Nutzer zur Bestätigung tippen muss. */
async function geraetename() {
  try {
    const { rows } = await db.query('SELECT hostname FROM system_settings WHERE id = 1');
    const aus_db = rows[0]?.hostname;
    if (aus_db && String(aus_db).trim()) {
      return String(aus_db).trim();
    }
  } catch (err) {
    logger.warn(`[werksreset] Gerätename nicht aus der Datenbank lesbar: ${err.message}`);
  }
  return process.env.MDNS_NAME || os.hostname() || 'arasul';
}

/**
 * Was ein Werksreset dieser Stufe kosten würde, ohne etwas anzufassen.
 */
async function vorschau({ stufe, modelleLoeschen = false } = {}) {
  const tabellen = tabellenFuer(stufe, modelleLoeschen);
  const unbekannt = await unbekannteTabellen();

  // Achtzig Zaehlabfragen nacheinander machen die Vorschau spuerbar traege,
  // achtzig gleichzeitig reissen den Verbindungspool leer (database.js klinkt
  // bei mehr als zehn Wartenden aus, siehe gdprExport). Deshalb in Gruppen.
  const mitZahlen = [];
  const GLEICHZEITIG = 4;
  for (let i = 0; i < tabellen.length; i += GLEICHZEITIG) {
    const ergebnisse = await Promise.all(
      tabellen.slice(i, i + GLEICHZEITIG).map(async eintrag => {
        try {
          const { rows } = await db.query(
            `SELECT count(*)::int AS n FROM ${alsBezeichner(eintrag.name)}`
          );
          return { ...eintrag, zeilen: rows[0].n };
        } catch (err) {
          logger.warn(`[werksreset] Vorschau für ${eintrag.name} fehlgeschlagen: ${err.message}`);
          return { ...eintrag, zeilen: null };
        }
      })
    );
    mitZahlen.push(...ergebnisse);
  }

  const ordner = [...ORDNER.inhalte, ...(stufe === 'auslieferung' ? ORDNER.auslieferung : [])];
  const ordnerStand = [];
  for (const [pfad, zweck] of ordner) {
    let eintraege = null;
    try {
      eintraege = (await fsp.readdir(pfad)).length;
    } catch {
      eintraege = null;
    }
    ordnerStand.push({ pfad, zweck, eintraege });
  }

  return {
    stufe,
    modelleLoeschen,
    geraetename: await geraetename(),
    tabellen: mitZahlen,
    zeilenGesamt: mitZahlen.reduce((s, t) => s + (t.zeilen ?? 0), 0),
    ordner: ordnerStand,
    bleibt: bleibt(stufe, { modelleLoeschen, lokaleKi: lokaleKiAn() }),
    unbekannteTabellen: unbekannt,
    durchfuehrbar: unbekannt.length === 0,
  };
}

/**
 * Tabellen leeren. Reihenfolge ergibt sich aus den Fremdschlüsseln, nicht aus
 * einer Liste: was in dieser Runde scheitert, kommt in die nächste. Eine Runde
 * ganz ohne Fortschritt ist ein echter Fehler und bricht ab.
 * @param {import('pg').PoolClient} client - Innerhalb einer Transaktion.
 */
async function leereTabellen(client, namen) {
  let offen = [...namen];
  const geleert = {};
  let runde = 0;

  while (offen.length > 0) {
    runde += 1;
    const gescheitert = [];
    let letzterFehler = null;

    for (const name of offen) {
      const marke = `wr_${runde}_${gescheitert.length}_${Object.keys(geleert).length}`;
      await client.query(`SAVEPOINT ${marke}`);
      try {
        const res = await client.query(`DELETE FROM ${alsBezeichner(name)}`);
        geleert[name] = res.rowCount;
        await client.query(`RELEASE SAVEPOINT ${marke}`);
      } catch (err) {
        await client.query(`ROLLBACK TO SAVEPOINT ${marke}`);
        gescheitert.push(name);
        letzterFehler = err;
      }
    }

    if (gescheitert.length === offen.length) {
      throw new ConflictError(
        `Werksreset abgebrochen: ${gescheitert.length} Tabellen lassen sich nicht leeren, ` +
          `zuletzt ${gescheitert[0]} (${letzterFehler?.message || 'ohne Meldung'})`
      );
    }
    offen = gescheitert;
  }

  return geleert;
}

/** Inhalt eines Ordners entfernen, den Ordner selbst behalten. */
async function leereOrdner(pfad) {
  let entfernt = 0;
  let eintraege;
  try {
    eintraege = await fsp.readdir(pfad);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { entfernt: 0, fehlend: true };
    }
    throw err;
  }
  for (const eintrag of eintraege) {
    await fsp.rm(path.join(pfad, eintrag), { recursive: true, force: true });
    entfernt += 1;
  }
  return { entfernt, fehlend: false };
}

/**
 * Werksreset ausführen.
 *
 * @param {object} opts
 * @param {'inhalte'|'auslieferung'} opts.stufe
 * @param {string} opts.bestaetigung - muss dem Gerätenamen entsprechen
 * @param {boolean} [opts.modelleLoeschen]
 * @param {string} [opts.ausgeloestVon]
 */
async function ausfuehren({ stufe, bestaetigung, modelleLoeschen = false, ausgeloestVon } = {}) {
  if (!STUFEN.includes(stufe)) {
    throw new ValidationError(`Unbekannte Stufe: ${stufe}. Erlaubt: ${STUFEN.join(', ')}`);
  }

  const name = await geraetename();
  if (String(bestaetigung || '').trim() !== name) {
    throw new ValidationError(`Bestätigung stimmt nicht. Es muss der Gerätename stehen: ${name}`);
  }

  const unbekannt = await unbekannteTabellen();
  if (unbekannt.length > 0) {
    throw new ConflictError(
      `Werksreset verweigert: ${unbekannt.length} Tabellen sind nicht eingeordnet ` +
        `(${unbekannt.join(', ')}). Ein Reset, der etwas stehen lässt, behauptet ` +
        `Vollständigkeit, die er nicht hat.`
    );
  }

  const begonnen = Date.now();
  const tabellen = tabellenFuer(stufe, modelleLoeschen).map(t => t.name);

  // ZUERST, vor jedem Loeschen: das Erstpasswort entwerten.
  //
  // bootstrap.js legt beim Start wieder einen Administrator an, sobald keiner
  // existiert UND ADMIN_PASSWORD noch in der .env steht. Liefe das Entwerten
  // erst nach der Transaktion, gaebe es ein Fenster: Stromausfall zwischen
  // Commit und Dateischreiben, und das Geraet startet mit leerer Tabelle, aber
  // gueltigem alten Passwort wieder hoch. Genau die Luege, gegen die dieser
  // Schritt gebaut ist. Ein Geraet, das fuenf Jahre unbeaufsichtigt laufen
  // soll, faellt irgendwann in dieses Fenster.
  //
  // Andersherum ist der Fehlerfall harmlos: entwertetes Passwort, Datenbank
  // noch heil. Deshalb bricht ein Fehlschlag hier ab, statt weiterzumachen.
  //
  // Kein Schreiben ueber Zwischendatei und Umbenennen: die .env ist als EINZELNE
  // Datei in den Container gebunden. Docker haengt sie ueber ihren inode ein,
  // ein rename wuerde die Bindung zerreissen und der Container laese danach
  // dauerhaft die alte Fassung.
  //
  // Bewusste Schieflage: scheitert die Transaktion danach, ist die .env schon
  // entwertet, ohne dass etwas geloescht wurde. Das ist harmlos, weil die
  // Anmeldung gegen den Hash in der Datenbank laeuft und ADMIN_PASSWORD nur
  // bootstrap.js interessiert, und zwar nur solange kein Administrator
  // existiert. Ein Vorbereiten mit Ruecknahme waere hier mehr Mechanik als der
  // Fall wert ist.
  if (stufe === 'auslieferung') {
    try {
      const { updateEnvVariable } = require('../../utils/envManager');
      await updateEnvVariable('ADMIN_PASSWORD', 'REDACTED_AFTER_BOOTSTRAP');
      await pruefeEntwertung();
      delete process.env.ADMIN_PASSWORD;
    } catch (err) {
      throw new ConflictError(
        `Werksreset abgebrochen, bevor etwas gelöscht wurde: das Erstpasswort ` +
          `lässt sich nicht entwerten (${err.message}). Ohne das legt das Gerät ` +
          `beim nächsten Start den alten Zugang mit dem alten Passwort wieder an.`
      );
    }
  }

  logger.warn(
    `[werksreset] Stufe "${stufe}" gestartet von ${ausgeloestVon || 'unbekannt'}, ` +
      `${tabellen.length} Tabellen, Modelle ${modelleLoeschen ? 'mit' : 'ohne'}`
  );

  const geleert = await db.transaction(async client => {
    const ergebnis = await leereTabellen(client, tabellen);
    if (stufe === 'auslieferung') {
      await werkseinstellungen(client);
      // Der Merker, ohne den bootstrap.js beim naechsten Start wieder einen
      // Administrator aus ADMIN_PASSWORD anlegt. Das Entwerten in der .env
      // allein reicht nicht: compose reicht dasselbe Passwort zusaetzlich als
      // Docker-Secret durch, und die Datei liegt read-only im Container.
      await client.query(
        `INSERT INTO arasul.geraet (id, werksreset_am, werksreset_stufe)
              VALUES (1, now(), $1)
         ON CONFLICT (id) DO UPDATE
                SET werksreset_am = now(), werksreset_stufe = EXCLUDED.werksreset_stufe`,
        [stufe]
      );
    }
    return ergebnis;
  });

  const ordner = [...ORDNER.inhalte, ...(stufe === 'auslieferung' ? ORDNER.auslieferung : [])];
  const ordnerErgebnis = [];
  for (const [pfad, zweck] of ordner) {
    try {
      const { entfernt, fehlend } = await leereOrdner(pfad);
      ordnerErgebnis.push({ pfad, zweck, entfernt, fehlend });
    } catch (err) {
      logger.error(`[werksreset] Ordner ${pfad} nicht leerbar: ${err.message}`);
      ordnerErgebnis.push({ pfad, zweck, fehler: err.message });
    }
  }

  const nebenwirkungen = await raeumeUmsysteme({ stufe, modelleLoeschen });

  if (stufe === 'auslieferung') {
    // `admin_users` ist leer, aber `requireAuth` haelt jede Identitaet bis zu
    // 60 Sekunden im Speicher. Ohne diese Zeile kaeme die Sitzung, die den
    // Reset ausgeloest hat, danach noch eine Minute lang durch, gegen eine
    // Datenbank ohne einen einzigen Administrator. Genau den Zustand soll die
    // Stufe herstellen.
    require('../../middleware/auth').clearUserCache();
  }

  systemSettingsService
    .reload()
    .catch(err => logger.warn(`[werksreset] Einstellungen nicht neu geladen: ${err.message}`));
  cacheService.clear();

  const bericht = {
    stufe,
    modelleLoeschen,
    geraetename: name,
    ausgeloestVon: ausgeloestVon || null,
    dauerMs: Date.now() - begonnen,
    tabellen: geleert,
    zeilenGesamt: Object.values(geleert).reduce((s, n) => s + n, 0),
    ordner: ordnerErgebnis,
    bleibt: bleibt(stufe, { modelleLoeschen, lokaleKi: lokaleKiAn() }),
    ...nebenwirkungen,
  };

  logger.warn(
    `[werksreset] Stufe "${stufe}" fertig: ${bericht.zeilenGesamt} Zeilen, ` +
      `${bericht.dauerMs} ms`
  );
  return bericht;
}

/**
 * Nachlesen, ob das Entwerten wirklich gegriffen hat.
 *
 * Am 19.08.2026 in der Live-Abnahme aufgefallen: die .env des Geraets enthielt
 * ADMIN_PASSWORD zweimal, dotenv liess das spaetere Vorkommen gewinnen, und
 * der Schreiber ersetzte nur das erste. Der Reset meldete Erfolg, und der
 * naechste Start legte den alten Zugang mit dem alten Passwort wieder an.
 * Der Schreiber ist repariert; diese Probe sorgt dafuer, dass ein kuenftiger
 * Fehler derselben Art auffaellt, statt still durchzugehen.
 */
async function pruefeEntwertung() {
  const pfad = process.env.ENV_FILE_PATH || '/arasul/config/.env';
  const inhalt = await fsp.readFile(pfad, 'utf8');
  const offen = inhalt
    .split('\n')
    .filter(zeile => /^ADMIN_PASSWORD=/.test(zeile))
    .filter(zeile => zeile.trim() !== 'ADMIN_PASSWORD=REDACTED_AFTER_BOOTSTRAP');

  if (offen.length > 0) {
    throw new InternalError(
      `${offen.length} Zeile(n) mit ADMIN_PASSWORD stehen nach dem Entwerten noch anders da`
    );
  }
}

/**
 * Alles, was nicht in der Datenbank und nicht im Dateisystem des Backends liegt:
 * seit Phase C3 (27.08.2026) die App-Container und wahlweise die Modelle; bis
 * Phase B5 stand hier auch der n8n-Neustart. Jeder Punkt einzeln
 * abgesichert, ein nicht erreichbarer Nachbardienst darf den Reset nicht
 * zurücknehmen; er ist zu diesem Zeitpunkt schon geschehen.
 */
async function raeumeUmsysteme({ stufe, modelleLoeschen }) {
  const ergebnis = {};

  if (stufe === 'auslieferung') {
    // Die App-Container. Ihre Zeilen in `apps` und ihre Dateien sind weg;
    // ein weiterlaufender Container waere der Rest, den man erst bemerkt,
    // wenn er auf einem angeblich frischen Geraet einen Port beantwortet.
    // `stillEntfernen` breitet das Ergebnis in seinen Bericht aus, eine Zahl
    // waere dabei spurlos verschwunden.
    ergebnis.appContainer = await stillEntfernen('App-Container', async () => ({
      entfernt: await require('../app/appContainer').entferneAlle(),
    }));

    // Die Datenbanken der Apps (Phase H7). Gesucht wird ueber den Praefix
    // `arasul_app_` und nicht ueber `app_datenbanken` -- die Tabelle ist an
    // dieser Stelle schon geleert, und eine Datenbank mit den Daten des alten
    // Kunden auf einem angeblich fabrikneuen Geraet waere derselbe Rest wie
    // ein weiterlaufender Container.
    ergebnis.appDatenbanken = await stillEntfernen('App-Datenbanken', async () => ({
      entfernt: await require('../app/appDatenbank').entferneAlle(),
    }));
  }

  if (modelleLoeschen) {
    ergebnis.modelle = await stillEntfernen('Modelle', () => loescheAlleModelle());
  }

  return ergebnis;
}

/**
 * Alle Modelle von der Platte. Gefragt wird Ollama selbst, nicht die eigene
 * Tabelle: was wirklich Platz belegt, weiss nur die Laufzeit. Die Tabelle
 * `llm_installed_models` wird ohnehin geleert, wenn diese Option gewaehlt ist.
 */
async function loescheAlleModelle() {
  if (!lokaleKiAn()) {
    return { entfernt: 0, namen: [], fehler: [] };
  }
  const axios = require('axios');
  const services = require('../../config/services');
  const basis = services.llm.url;

  const { data } = await axios.get(`${basis}/api/tags`, { timeout: 15000 });
  const namen = (data?.models || []).map(m => m.name).filter(Boolean);

  const entfernt = [];
  const fehler = [];
  for (const name of namen) {
    try {
      await axios.delete(`${basis}/api/delete`, { data: { name }, timeout: 60000 });
      entfernt.push(name);
    } catch (err) {
      fehler.push(`${name}: ${err.message}`);
    }
  }
  return { entfernt: entfernt.length, namen: entfernt, fehler };
}

async function stillEntfernen(was, fn) {
  try {
    return { ok: true, ...(await fn()) };
  } catch (err) {
    logger.error(`[werksreset] ${was} nicht geräumt: ${err.message}`);
    return { ok: false, fehler: err.message };
  }
}

/**
 * Die Einzelzeile `system_settings` auf Werkswerte. Nicht löschen: an `id = 1`
 * hängt ein Dutzend Abfragen, und die Spaltendefaults sind die Werkswerte.
 */
/**
 * Der Spalten-Vorgabewert wandert unveraendert in ein UPDATE. Heute kommt er
 * ausschliesslich aus Migrationen, also aus dem eigenen Repository. Trotzdem
 * wird er geprueft, statt ihm zu glauben: diese Datei besteht darauf, dass
 * Vollstaendigkeit eine Pruefung ist und keine Fleissfrage, und dasselbe gilt
 * fuer Vertrauen. Was nicht wie ein einfacher Literalwert aussieht, wird NULL.
 * Das deckt auch `nextval(...)` ab, das hier nie gemeint sein kann.
 */
const WERKSWERT_RE =
  /^(-?\d+(\.\d+)?|true|false|NULL|'[^']*'(::[a-zA-Z_ ]+(\[\])?)?|now\(\)|CURRENT_TIMESTAMP)$/i;

function werkswert(vorgabe) {
  if (vorgabe === null || vorgabe === undefined) {
    return 'NULL';
  }
  const wert = String(vorgabe).trim();
  if (!WERKSWERT_RE.test(wert)) {
    logger.warn(
      `[werksreset] Vorgabewert "${wert}" ist kein einfacher Literalwert, Spalte wird auf NULL gesetzt`
    );
    return 'NULL';
  }
  return wert;
}

async function werkseinstellungen(client) {
  const { rows } = await client.query(
    `SELECT column_name, column_default
       FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'system_settings'
        AND column_name <> 'id'`
  );
  const zuweisungen = rows.map(spalte => {
    // Nicht-nullbare Spalten ohne Default gäbe es nur als Fehler im Schema.
    return `${escapeIdentifier(spalte.column_name)} = ${werkswert(spalte.column_default)}`;
  });
  if (zuweisungen.length === 0) {
    return;
  }
  await client.query(`UPDATE system_settings SET ${zuweisungen.join(', ')} WHERE id = 1`);
}

module.exports = {
  STUFEN,
  ORDNER,
  vorschau,
  ausfuehren,
  unbekannteTabellen,
  tabellenFuer,
  geraetename,
  // für Tests
  _leereTabellen: leereTabellen,
  _werkseinstellungen: werkseinstellungen,
  _werkswert: werkswert,
};
