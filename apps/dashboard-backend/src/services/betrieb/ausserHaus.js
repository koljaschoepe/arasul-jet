/**
 * Das Ziel ausser Haus (J76): SFTP oder S3, fuer den gemieteten Server, an dem
 * keine SSD steckt.
 *
 * Die Arbeit macht `ausser-haus.sh` im Sicherungs-Container (dort steht auch,
 * warum). Dieser Baustein reicht die Angaben hinein, macht aus einer Fehlerart
 * einen Satz und liest den Bericht, den das Skript hinterlaesst
 * (`ziel_bericht.json`, `ziel_staende.json`, `ziel_fremde.json`).
 *
 * ZUGANG UND SCHLUESSEL gehen in die Umgebung des Aufrufs, nie in die
 * Befehlszeile und nie in ein Protokoll; deshalb wird hier auch im Fehlerfall
 * keine Ausgabe des Skripts geloggt, sondern nur die Art.
 */

const fs = require('fs').promises;
const path = require('path');
const logger = require('../../utils/logger');
const { ConflictError, ServiceUnavailableError } = require('../../utils/errors');
const { imContainer } = require('./sicherungsContainer');

const SICHERUNGS_ORDNER = process.env.BACKUP_REPORT_PATH
  ? path.dirname(process.env.BACKUP_REPORT_PATH)
  : '/arasul/backups';
const BERICHT = path.join(SICHERUNGS_ORDNER, 'ziel_bericht.json');
const STAENDE = path.join(SICHERUNGS_ORDNER, 'ziel_staende.json');
const FREMDE = path.join(SICHERUNGS_ORDNER, 'ziel_fremde.json');
const SKRIPT = '/usr/local/bin/ausser-haus.sh';

const STUNDE_MS = 36e5;
/** Ab dann ist eine ausgebliebene Uebertragung eine Stoerung. */
const VERALTET_STUNDEN = 48;
/** Laenger laeuft keine (die Frist im Skript sind 20 Stunden): dann brach sie ab. */
const LAEUFT_HOECHSTENS_STUNDEN = 30;

const FEHLERTEXT = {
  angaben: 'Die Angaben zum Ziel sind nicht vollständig oder enthalten unerlaubte Zeichen.',
  hostschluessel_bestaetigen:
    'Der Server hat sich gemeldet. Vergleichen Sie seinen Fingerabdruck mit dem, den der Anbieter nennt, und bestätigen Sie ihn.',
  hostschluessel:
    'Der Server meldet sich mit einem anderen Hostschlüssel als beim Einrichten. Es wurde nichts übertragen. Fragen Sie beim Anbieter nach, ob der Schlüssel gewechselt hat, und prüfen Sie das Ziel dann neu.',
  anmeldung: 'Das Ziel hat den Zugang abgelehnt. Prüfen Sie Benutzer und Passwort oder Schlüssel.',
  nicht_erreichbar:
    'Das Ziel antwortet nicht. Prüfen Sie Adresse und Port und ob der Server dort läuft.',
  ordner: 'Im angegebenen Ordner lässt sich nichts anlegen. Prüfen Sie den Pfad und die Rechte.',
  voll: 'Am Ziel ist kein Platz mehr. Ältere Stände bleiben dort liegen, neue kommen nicht an. Vergrößern Sie den Speicher oder räumen Sie dort auf.',
  abgelehnt:
    'Das Ziel hat das Schreiben abgelehnt. Meist ist es voll; ältere Stände bleiben dort liegen.',
  gesperrt:
    'Am Ziel ist die Sicherung noch gesperrt, meist von einem abgebrochenen Lauf. Die Sperre löst sich von selbst, die nächste Übertragung versucht es wieder.',
  zeitlimit:
    'Die Übertragung wurde nicht rechtzeitig fertig. In der nächsten Nacht geht es dort weiter, wo sie stehen blieb.',
  repo_unlesbar:
    'Im Ordner am Ziel liegt etwas, das sich mit dem Schlüssel dieses Geräts nicht öffnen lässt. Nehmen Sie einen anderen Ordner.',
  code_passt_nicht:
    'Mit diesem Wiederherstellungscode liegt am Ziel keine Sicherung. Prüfen Sie Code und Ordner.',
  schluessel_fehlt: 'Diesem Gerät fehlt der Sicherungsschlüssel. Ohne ihn geht nichts hinaus.',
  zugang_unlesbar:
    'Der gespeicherte Zugang lässt sich nicht mehr lesen. Tragen Sie das Ziel neu ein.',
  kein_stand: 'Auf diesem Gerät gibt es noch keinen Stand zum Übertragen.',
  kein_ziel: 'Es ist kein Ziel außer Haus eingerichtet.',
  abgebrochen: 'Die letzte Übertragung brach ab, bevor sie fertig war.',
  schon_bestaetigt:
    'Der Code ist schon als verwahrt bestätigt und wird hier nicht noch einmal gezeigt. Am Server selbst zeigt ihn das Skript „wiederherstellungscode.sh“.',
};
const textZu = art =>
  FEHLERTEXT[art] ??
  'Das Ziel hat unerwartet geantwortet. Einzelheiten stehen im Protokoll des Sicherungsdienstes.';

/**
 * Die Staende einer frueheren Installation, zuletzt mit ihrem Code gelesen.
 * Nur im Speicher und ohne den Code: eine Auswahl, kein Zustand des Geraets.
 */
let fruehere = [];
let mitCode = false;

async function leseJson(pfad) {
  try {
    const inhalt = JSON.parse(await fs.readFile(pfad, 'utf8'));
    return inhalt && typeof inhalt === 'object' ? inhalt : null;
  } catch {
    return null;
  }
}

const alterStunden = zeit => (Date.now() - Date.parse(zeit)) / STUNDE_MS;

/**
 * Staende eines anderen Schluessels am Ziel (J87), zuletzt vom Skript gelesen.
 * Dieses Geraet kann sie weder oeffnen noch loeschen; gezeigt wird der Ordner,
 * damit jemand sie dort findet. `null`, solange niemand nachgesehen hat.
 */
async function fremdeStaende() {
  const b = await leseJson(FREMDE);
  if (!Array.isArray(b?.staende)) {
    return null;
  }
  return {
    geprueft: b.zeitpunkt ?? null,
    liste: b.staende
      .filter(s => /^staende-[0-9a-f]{16}$/.test(s?.name))
      .map(s => ({
        ordner: `arasul-sicherung/${s.name}`,
        anzahl: s.anzahl ?? 0,
        bytes: s.bytes ?? 0,
        aeltester: s.aeltester ?? null,
        neuester: s.neuester ?? null,
      })),
  };
}

/**
 * Wie es um das Ziel steht, fuer Oberflaeche und Waechter. `status`:
 * `neu` (eingerichtet, noch nichts uebertragen), `laeuft`, `ok`, `fehler`,
 * `wartet` (am Ziel liegen Staende, die dieses Geraet nicht kennt).
 */
async function zustand() {
  const b = await leseJson(BERICHT);
  if (!b?.ziel) {
    return { eingerichtet: false };
  }
  let status = b.status;
  let { fehler = null } = b;
  if (status === 'laeuft' && !(alterStunden(b.laeuft_seit) < LAEUFT_HOECHSTENS_STUNDEN)) {
    status = 'fehler';
    fehler = { art: 'abgebrochen', zeitpunkt: b.laeuft_seit, seit: b.laeuft_seit };
  }
  const zuletzt = b.letzte?.zeitpunkt ?? b.eingerichtet ?? null;
  return {
    eingerichtet: true,
    seit: b.eingerichtet ?? null,
    ziel: b.ziel,
    status,
    laeuftSeit: status === 'laeuft' ? b.laeuft_seit : null,
    letzte: b.letzte
      ? {
          zeitpunkt: b.letzte.zeitpunkt,
          stand: b.letzte.stand ?? null,
          dauerSekunden: b.letzte.dauer_s ?? null,
        }
      : null,
    staende: Number.isFinite(b.staende) ? b.staende : null,
    fehler: fehler
      ? {
          art: fehler.art,
          text: textZu(fehler.art),
          zeitpunkt: fehler.zeitpunkt,
          seit: fehler.seit,
        }
      : null,
    veraltet: status !== 'laeuft' && !(alterStunden(zuletzt) < VERALTET_STUNDEN),
    // Aeltere Staende am Ziel liessen sich nicht entfernen: kein Ausfall.
    aufraeumenOffen: b.hinweis === 'aufraeumen',
    schluesselVerwahrt: b.schluessel_bestaetigt === true,
    fremde: await fremdeStaende(),
  };
}

/** Das Skript rufen und seine Ergebniszeile lesen. */
async function rufe(befehl, { zeitlimitMs = 10 * 60_000, env = [] } = {}) {
  const { code, ausgabe } = await imContainer([SKRIPT, befehl], zeitlimitMs, env, {
    ungekuerzt: true,
  });
  const zeile = ausgabe
    .split('\n')
    .filter(z => z.startsWith('ERGEBNIS '))
    .at(-1);
  let ergebnis = null;
  try {
    ergebnis = zeile ? JSON.parse(zeile.slice('ERGEBNIS '.length)) : null;
  } catch {
    // Keine lesbare Zeile: unten ein Fehlschlag.
  }
  if (ergebnis && !ergebnis.ok) {
    logger.warn(`Ziel außer Haus: ${befehl} gescheitert (${ergebnis.art})`);
  }
  return { code, ergebnis };
}

/** Wie `rufe`, aber ein Fehlschlag ist ein 409 mit dem Satz dazu. */
async function rufeOderWirf(befehl, optionen) {
  const { ergebnis } = await rufe(befehl, optionen);
  if (!ergebnis?.ok) {
    throw new ConflictError(textZu(ergebnis?.art), {
      art: ergebnis?.art ?? 'fehler',
      ...(ergebnis?.fingerabdruck ? { fingerabdruck: ergebnis.fingerabdruck } : {}),
    });
  }
  return ergebnis;
}

/** Ein Befehl ohne Ergebniszeile. */
async function fuehreAus(befehl) {
  const { code } = await rufe(befehl, { zeitlimitMs: 60_000 });
  if (code !== 0) {
    throw new ServiceUnavailableError(
      'Der Sicherungsdienst hat den Auftrag nicht ausgeführt. Versuchen Sie es noch einmal.'
    );
  }
}

const zielEnv = ziel => [`ARASUL_ZIEL=${JSON.stringify(ziel)}`];

async function pruefe(ziel) {
  const { ergebnis } = await rufe('pruefen', { env: zielEnv(ziel) });
  if (ergebnis?.ok) {
    return { erfolg: true, staende: ergebnis.staende, neuester: ergebnis.neuester };
  }
  const art = ergebnis?.art ?? 'fehler';
  return {
    erfolg: false,
    art,
    text: textZu(art),
    fingerabdruck: ergebnis?.fingerabdruck ?? null,
  };
}

async function setze(ziel) {
  const ergebnis = await rufeOderWirf('setzen', { env: zielEnv(ziel) });
  fruehere = [];
  if (!ergebnis.wartet) {
    await fuehreAus('anstossen');
  }
  return {
    erfolg: true,
    staende: ergebnis.staende,
    neuester: ergebnis.neuester,
    wartet: ergebnis.wartet === true,
  };
}

async function entferne() {
  fruehere = [];
  await fuehreAus('entfernen');
}

async function setzeFort() {
  fruehere = [];
  await fuehreAus('fortsetzen');
}

async function uebertrage({ fortsetzen = false } = {}) {
  const jetzt = await zustand();
  if (!jetzt.eingerichtet) {
    throw new ConflictError(FEHLERTEXT.kein_ziel);
  }
  if (jetzt.status === 'laeuft') {
    throw new ConflictError('Es läuft schon eine Übertragung.');
  }
  if (fortsetzen) {
    await setzeFort();
  } else if (jetzt.status === 'wartet') {
    throw new ConflictError(
      'Am Ziel liegen Stände, die dieses Gerät nicht kennt. Holen Sie sie zuerst zurück oder entscheiden Sie, hier weiter zu sichern.'
    );
  }
  await fuehreAus('anstossen');
}

/** Die Staende am Ziel, wie sie zuletzt gelesen wurden. */
async function staende() {
  if (fruehere.length > 0) {
    return fruehere;
  }
  const b = await leseJson(STAENDE);
  return Array.isArray(b?.staende) ? b.staende : [];
}

/** Ob `staende()` gerade die einer frueheren Installation nennt (nur mit deren Code zu holen). */
const mitFruehererSicherung = () => mitCode && fruehere.length > 0;

async function leseStaendeAmZiel(wiederherstellungscode) {
  const ergebnis = await rufeOderWirf('staende', {
    zeitlimitMs: 30 * 60_000,
    env: wiederherstellungscode ? [`ARASUL_WIEDERHERSTELLUNGSCODE=${wiederherstellungscode}`] : [],
  });
  // Ohne Code sind es die eigenen; die nennt sonst die Datei des Skripts.
  fruehere = ergebnis.staende;
  mitCode = Boolean(wiederherstellungscode);
  return fruehere;
}

async function zeigeSchluessel() {
  return (await rufeOderWirf('schluessel')).code;
}

async function bestaetigeSchluessel() {
  await fuehreAus('schluessel-bestaetigt');
}

module.exports = {
  zustand,
  pruefe,
  setze,
  entferne,
  setzeFort,
  uebertrage,
  staende,
  mitFruehererSicherung,
  leseStaendeAmZiel,
  zeigeSchluessel,
  bestaetigeSchluessel,
  FEHLERTEXT,
};
