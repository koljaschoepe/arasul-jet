/**
 * Der Fristwaechter (J80, J86): bevor das Geraet zum ersten Mal Staende von vor
 * einer Aenderung loescht oder Kopien von vor einem Zurueckholen, erfaehrt es der
 * Admin.
 *
 * Ab wann geloescht wird, legt die Sicherung fest (`frist_pruefen` in
 * `staende.sh`, 14 Tage Vorlauf), fuer beide Arten getrennt. Die Seite der
 * Sicherung zeigt es; dieser Baustein legt dazu je Art EINE Meldung in
 * `notification_events` ab, auf demselben Weg wie der Schluesselwaechter. Das ist
 * keine Stoerung, deshalb `info` und nicht `critical`.
 */

const db = require('../../database');
const logger = require('../../utils/logger');
const sicherungsdienst = require('./sicherungsdienst');

const INTERVALL_MS = 5 * 60 * 1000;

const gemeldet = new Set();

/** Was es anzukuendigen gibt: je Art die Frist, ihre Kennung und der Text. */
function ankuendigungen({ staende, weitereKopien }) {
  const kopien = weitereKopien?.vorZurueckholen;
  return [
    {
      frist: staende?.vorherFrist,
      vorsatz: '',
      titel: 'Ältere Stände der Sicherung entfallen bald',
      was: 'Stände von vor einem Zurückholen, Live-Schalten oder Einspielen',
      tage: staende?.aufbewahrung?.vorherTage ?? 90,
    },
    {
      frist: kopien?.frist,
      vorsatz: 'kopien:',
      titel: 'Ältere Kopien von vor einem Zurückholen entfallen bald',
      was: 'Kopien, die es vor einem Zurückholen angelegt hat',
      tage: kopien?.tage ?? 90,
    },
  ].filter(a => a.frist && Date.parse(a.frist.loeschtAb) > Date.now());
}

/** Eine Ankuendigung ablegen, wenn es sie noch nicht gibt; `true`, wenn sie neu ist. */
async function melde({ frist, vorsatz, titel, was, tage }) {
  const kennung = `${vorsatz}${frist.loeschtAb}`;
  if (gemeldet.has(kennung)) {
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
    await db.query(
      `INSERT INTO notification_events
         (event_type, event_category, source_service, severity, title, message, metadata)
       VALUES ('backup', 'status_change', 'backup-service', 'info', $1, $2, $3::jsonb)`,
      [
        titel,
        `Ab dem ${tag} löscht das Gerät ${was}, sobald sie älter als ${tage} Tage sind.`,
        JSON.stringify({ frist: kennung, betroffen: frist.betroffen }),
      ]
    );
    logger.info(`Löschfrist angekündigt (${kennung})`);
  }
  gemeldet.add(kennung);
  return rows.length === 0;
}

/** Einmal nachsehen; `true`, wenn eine Meldung angelegt wurde. Wirft nicht. */
async function pruefe() {
  let neu = false;
  try {
    for (const ankuendigung of ankuendigungen(await sicherungsdienst.status())) {
      neu = (await melde(ankuendigung)) || neu;
    }
  } catch (fehler) {
    logger.warn(`Fristwächter: ${fehler.message}`);
  }
  return neu;
}

function starten() {
  pruefe();
  return setInterval(pruefe, INTERVALL_MS);
}

/** Nur fuer Tests. */
function zuruecksetzen() {
  gemeldet.clear();
}

module.exports = { pruefe, starten, zuruecksetzen };
