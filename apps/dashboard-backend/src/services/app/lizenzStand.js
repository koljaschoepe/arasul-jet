/**
 * Welche Lizenz dieses Geraet zuletzt trug (J74, Migration 223): EINE Zeile
 * mit Art, Firma und Laufzeit.
 *
 * Die Lizenzdatei sagt, was das Geraet JETZT darf. Ob ein Abo abgelaufen ist,
 * haengt nicht daran, dass seine Datei noch da liegt. `licenseService` merkt
 * sich die Laufzeit deshalb hier und fragt danach, wenn keine gueltige Lizenz
 * am Geraet liegt. Was daraus folgt, entscheidet `licenseService`.
 *
 * `database` wird erst beim Aufruf geholt: der Lizenzdienst laeuft auch ohne
 * Datenbank (`scripts/test/lizenz-signatur.js`, `cli/lizenz.js fingerabdruck`).
 */

/**
 * Merkt sich die Lizenz, die am Geraet zuletzt wirkte, auch wenn ihre Laufzeit
 * kuerzer ist als die vorige. Dieselbe noch einmal schreibt nichts.
 */
async function merke({ art, firma, giltAb, giltBis }) {
  const db = require('../../database');
  await db.query(
    `INSERT INTO public.lizenz_stand AS s (id, art, firma, gilt_ab, gilt_bis)
     VALUES (1, $1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE
       SET art = EXCLUDED.art, firma = EXCLUDED.firma, gilt_ab = EXCLUDED.gilt_ab,
           gilt_bis = EXCLUDED.gilt_bis, geaendert_am = NOW()
     WHERE (s.art, s.firma, s.gilt_ab, s.gilt_bis)
           IS DISTINCT FROM (EXCLUDED.art, EXCLUDED.firma, EXCLUDED.gilt_ab, EXCLUDED.gilt_bis)`,
    [art, firma ?? null, giltAb ?? null, giltBis],
    { retryable: true }
  );
}

/** Die gemerkte Lizenz, oder `null` fuer ein Geraet, das nie eine trug. */
async function hole() {
  const db = require('../../database');
  const { rows } = await db.query(
    'SELECT art, firma, gilt_ab, gilt_bis FROM public.lizenz_stand WHERE id = 1'
  );
  const zeile = rows[0];
  if (!zeile?.gilt_bis) {
    return null;
  }
  return {
    art: zeile.art,
    firma: zeile.firma,
    giltAb: zeile.gilt_ab,
    giltBis: new Date(zeile.gilt_bis),
  };
}

module.exports = { merke, hole };
