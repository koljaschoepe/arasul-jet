/**
 * Der Zielwaechter (J76): faellt das Ziel ausser Haus aus, sieht der Admin es.
 *
 * Die Sicherung am Geraet laeuft weiter und bleibt gruen, auch wenn nichts mehr
 * hinausgeht; genau deshalb braucht der Ausfall eine eigene Meldung. Sie geht
 * nach `notification_events` wie die des Schluesselwaechters
 * (`schluesselWaechter.js`), EINMAL JE STOERUNG: solange derselbe Ausfall
 * dauert, bleibt sein Beginn (`seit`) derselbe, und nach einem Neustart steht
 * die Meldung schon in der Tabelle.
 */

const db = require('../../database');
const logger = require('../../utils/logger');
const ausserHaus = require('./ausserHaus');

const INTERVALL_MS = 5 * 60 * 1000;
const TITEL = 'Sicherung außer Haus ausgefallen';

/** Was zu melden ist, oder `null`. */
function stoerung(z) {
  if (!z.eingerichtet) {
    return null;
  }
  if (z.fehler && z.status !== 'laeuft') {
    return { kennung: `fehler:${z.fehler.seit}`, text: z.fehler.text };
  }
  if (z.veraltet) {
    return {
      kennung: `veraltet:${z.letzte?.zeitpunkt ?? z.seit}`,
      text:
        z.status === 'wartet'
          ? 'Am Ziel liegen Stände, die dieses Gerät nicht kennt. Bis Sie entscheiden, was damit geschieht, wird nichts übertragen.'
          : 'Seit über 48 Stunden ist keine Sicherung mehr am Ziel angekommen.',
    };
  }
  return null;
}

let zuletztGemeldet = null;

/** Einmal nachsehen; `true`, wenn eine Meldung angelegt wurde. Wirft nicht. */
async function pruefe() {
  try {
    const s = stoerung(await ausserHaus.zustand());
    if (!s || s.kennung === zuletztGemeldet) {
      return false;
    }
    const { rows } = await db.query(
      `SELECT 1 FROM notification_events
        WHERE event_type = 'backup' AND metadata->>'ziel' = $1
        LIMIT 1`,
      [s.kennung]
    );
    if (rows.length === 0) {
      await db.query(
        `INSERT INTO notification_events
           (event_type, event_category, source_service, severity, title, message, metadata)
         VALUES ('backup', 'failure', 'backup-service', 'critical', $1, $2, $3::jsonb)`,
        [
          TITEL,
          `${s.text} Die Sicherung auf dem Gerät läuft weiter.`,
          JSON.stringify({ ziel: s.kennung }),
        ]
      );
      logger.warn(`Ziel außer Haus gestört (${s.kennung}) -- Admin benachrichtigt`);
    }
    zuletztGemeldet = s.kennung;
    return rows.length === 0;
  } catch (fehler) {
    logger.warn(`Zielwächter: ${fehler.message}`);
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
