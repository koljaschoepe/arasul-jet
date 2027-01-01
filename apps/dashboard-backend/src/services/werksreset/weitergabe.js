/**
 * Alles loeschen vor Rueckgabe oder Verkauf (J81, 01.01.2027).
 *
 * Die beiden Stufen in `werksreset.js` raeumen im laufenden Betrieb und lassen
 * deshalb liegen, was ein laufendes Geraet braucht: den Firmenordner, die
 * Sicherungen, die Aenderungsprotokolle der Datenbank, Zertifikate. Wer das
 * Geraet weitergibt, haelt es trotzdem fuer leer. Dieser Weg macht es leer.
 *
 * DIE ARBEIT MACHT `scripts/setup/factory-reset.sh` AM HOST, dasselbe Skript wie
 * von Hand: ein Backend kann die Datenbank, an der es haengt, und die Ordner, in
 * denen es laeuft, nicht selbst wegraeumen. Gestartet wird es wie das Einspielen
 * einer Fassung (`betrieb/amHost.js`).
 *
 * DER BERICHT KOMMT TROTZDEM IM BROWSER AN. Das Skript laesst dieses Backend und
 * Traefik bis zuletzt stehen und schreibt den Stand nach `/tmp` in diesen
 * Container. Zu dem Zeitpunkt gibt es keine Datenbank und keine Anmeldung mehr;
 * wer fragen darf, weist sich mit der Kennung aus, die der Start genau einmal
 * ausgegeben hat. Ist das Ergebnis abgeholt, gehen auch diese beiden.
 */

const fs = require('fs').promises;
const crypto = require('crypto');
const amHost = require('../betrieb/amHost');
const fassungsdienst = require('../betrieb/fassungsdienst');
const werksreset = require('./werksreset');
const { bleibt, geht } = require('./umfang');
const { lokaleKiAn } = require('../../utils/bausteine');
const logger = require('../../utils/logger');
const {
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
  ValidationError,
} = require('../../utils/errors');

/** Dieselben Namen wie in `factory-reset.sh`. */
const HELFER = 'arasul-weitergabe';
const STAND_DATEI = '/tmp/arasul-weitergabe.json';
const GELESEN_DATEI = '/tmp/arasul-weitergabe-gelesen';

/** Die Kennung des laufenden Auftrags; nur im Speicher, sie ueberlebt nichts. */
let kennung = null;

/** Geht der Weg auf diesem Geraet? Die Antwort ist ein Satz fuer einen Menschen. */
async function wegPruefen() {
  const vonHand =
    'Von hier aus geht das auf diesem Gerät nicht. Am Gerät selbst löscht „sudo bash scripts/setup/factory-reset.sh“ dasselbe.';
  // Der Pruefstand laeuft NEBEN einem echten Geraet, aus demselben Ordner: das
  // Skript am Host traefe dessen Daten, nicht die des Pruefstands.
  if (amHost.PRAEFIX) {
    return { moeglich: false, grund: vonHand };
  }
  try {
    const host = await amHost.ermittleHost();
    if (!host.wurzel || !amHost.SICHERER_PFAD.test(host.wurzel)) {
      return { moeglich: false, grund: vonHand };
    }
    return { moeglich: true, grund: null, host };
  } catch (fehler) {
    logger.info(`[weitergabe] nicht möglich: ${fehler.message}`);
    return { moeglich: false, grund: vonHand };
  }
}

/** Was geht, was bleibt, und ob der Knopf hier ueberhaupt etwas ausrichtet. */
async function vorschau({ modelleLoeschen = false } = {}) {
  const weg = await wegPruefen();
  const umstand = { modelleLoeschen, lokaleKi: lokaleKiAn() };
  return {
    geraetename: await werksreset.geraetename(),
    modelleLoeschen,
    geht: geht('weitergabe', umstand),
    bleibt: bleibt('weitergabe', umstand),
    moeglich: weg.moeglich,
    grund: weg.grund,
  };
}

/** Name und Weg pruefen. Aendert nichts und steht vor der Frage nach dem Passwort. */
async function pruefe({ bestaetigung }) {
  const name = await werksreset.geraetename();
  if (String(bestaetigung || '').trim() !== name) {
    throw new ValidationError(`Bestätigung stimmt nicht. Es muss der Gerätename stehen: ${name}`);
  }
  const weg = await wegPruefen();
  if (!weg.moeglich) {
    throw new ServiceUnavailableError(weg.grund);
  }
  if (kennung) {
    throw new ConflictError('Das Löschen läuft schon.');
  }
  // Mitten im Einspielen stuenden zwei Ordner da, und geloescht wuerde einer.
  if ((await fassungsdienst.stand()).laeuft) {
    throw new ConflictError(
      'Gerade wird eine neue Fassung eingespielt. Warten Sie, bis das fertig ist.'
    );
  }
  return weg.host;
}

/**
 * Starten. Ab hier gibt es kein Zurueck.
 * @returns {Promise<{kennung: string}>}
 */
async function starte({ bestaetigung, modelleLoeschen = false, ausgeloestVon } = {}) {
  const host = await pruefe({ bestaetigung });
  if (kennung) {
    throw new ConflictError('Das Löschen läuft schon.');
  }
  kennung = crypto.randomBytes(32).toString('hex');
  logger.warn(`[weitergabe] Alles wird gelöscht, gestartet von ${ausgeloestVon || 'unbekannt'}`);
  try {
    await Promise.all([STAND_DATEI, GELESEN_DATEI].map(d => fs.rm(d, { force: true })));
    await amHost.starteAmHost(host, {
      name: HELFER,
      etikett: 'arasul.weitergabe',
      skript: 'scripts/setup/factory-reset.sh',
      argumente: ['--weitergabe', ...(modelleLoeschen ? ['--mit-modellen'] : [])],
      alsRoot: true,
    });
  } catch (fehler) {
    kennung = null;
    throw fehler;
  }
  return { kennung };
}

function kennungStimmt(wert) {
  const a = Buffer.from(String(wert || ''));
  const b = Buffer.from(kennung || '');
  return kennung !== null && a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Der Stand fuer den, der gestartet hat. */
async function stand(wert) {
  if (!kennungStimmt(wert)) {
    throw new NotFoundError('Zu dieser Kennung läuft nichts.');
  }
  let bericht;
  try {
    bericht = JSON.parse(await fs.readFile(STAND_DATEI, 'utf8'));
  } catch {
    return { status: 'laeuft', schritt: 'Das Löschen beginnt', punkte: [] };
  }
  return bericht;
}

/** Der Browser hat das Ergebnis: das Skript raeumt den Rest. */
async function abgeholt(wert) {
  if (!kennungStimmt(wert)) {
    throw new NotFoundError('Zu dieser Kennung läuft nichts.');
  }
  await fs.writeFile(GELESEN_DATEI, '');
}

module.exports = { vorschau, pruefe, starte, stand, abgeholt, wegPruefen, HELFER };
