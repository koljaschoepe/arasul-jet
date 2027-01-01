/**
 * Der Fristwaechter (J80): bevor das Geraet zum ersten Mal Staende von vor einer
 * Aenderung loescht, erfaehrt es der Admin.
 *
 * Ab wann geloescht wird, legt die Sicherung fest (`staende.sh`, 14 Tage
 * Vorlauf) und schreibt es nach `staende.json`. Die Seite der Sicherung zeigt
 * es; dieser Baustein legt dazu EINE Meldung in `notification_events` ab, auf
 * demselben Weg wie der Schluesselwaechter. Das ist keine Stoerung, deshalb
 * `info` und nicht `critical`.
 */

const db = require('../../database');
const logger = require('../../utils/logger');
const sicherungsdienst = require('./sicherungsdienst');

const INTERVALL_MS = 5 * 60 * 1000;
const TITEL = 'Ältere Stände der Sicherung entfallen bald';

let zuletztGemeldet = null;

/** Einmal nachsehen; `true`, wenn eine Meldung angelegt wurde. Wirft nicht. */
async function pruefe() {
  try {
    const { staende } = await sicherungsdienst.status();
    const frist = staende?.vorherFrist;
    if (!frist || Date.parse(frist.loeschtAb) <= Date.now()) {
      return false;
    }
    const kennung = String(frist.loeschtAb);
    if (kennung === zuletztGemeldet) {
      return false;
    }
    const { rows } = await db.query(
      `SELECT 1 FROM notification_events
        WHERE event_type = 'backup' AND metadata->>'frist' = $1
        LIMIT 1`,
      [kennung]
    );
    if (rows.length === 0) {
      const tag = new Date(frist.loeschtAb).toLocaleDateString('de-DE', {
        timeZone: process.env.TZ || 'Europe/Berlin',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const tage = staende.aufbewahrung?.vorherTage ?? 90;
      await db.query(
        `INSERT INTO notification_events
           (event_type, event_category, source_service, severity, title, message, metadata)
         VALUES ('backup', 'status_change', 'backup-service', 'info', $1, $2, $3::jsonb)`,
        [
          TITEL,
          `Ab dem ${tag} löscht das Gerät Stände von vor einem Zurückholen, Live-Schalten oder ` +
            `Einspielen, sobald sie älter als ${tage} Tage sind.`,
          JSON.stringify({ frist: kennung, betroffen: frist.betroffen }),
        ]
      );
      logger.info(`Frist der Stände davor angekündigt (ab ${kennung})`);
    }
    zuletztGemeldet = kennung;
    return rows.length === 0;
  } catch (fehler) {
    logger.warn(`Fristwächter: ${fehler.message}`);
    return false;
  }
}

function starten() {
  pruefe();
  return setInterval(pruefe, INTERVALL_MS);
}

/** Nur fuer Tests. */
function zuruecksetzen() {
  zuletztGemeldet = null;
}

module.exports = { pruefe, starten, zuruecksetzen };
