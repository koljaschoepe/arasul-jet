/**
 * Werte der Datenbank, die mit dem Geheimnis des Geraets verschluesselt sind
 * (`utils/tokenCrypto.js`), auf das Geheimnis DIESES Geraets umschluesseln
 * (J76). Gebraucht wird das nur nach einem Zurueckholen auf einen anderen
 * Server: dort ist `JWT_SECRET` ein anderes.
 *
 * Wer eine weitere Spalte mit `encryptToken` fuellt, traegt sie hier ein
 * (`__tests__/unit/umschluesseln.test.js` zaehlt nach).
 */

const db = require('../../database');
const { encryptToken, decryptToken } = require('../../utils/tokenCrypto');

const SPALTEN = [
  { tabelle: 'public.zweiter_faktor', spalte: 'geheimnis' },
  { tabelle: 'public.ki_zugang', spalte: 'schluessel' },
  { tabelle: 'public.app_datenbanken', spalte: 'passwort' },
  { tabelle: 'public.flow_settings', spalte: 'extern_schluessel' },
];

function lies(wert, geheimnis) {
  try {
    return decryptToken(wert, geheimnis);
  } catch {
    return null;
  }
}

/** Die Zeilen, die dieses Geraet nicht lesen kann. */
async function unlesbareZeilen({ tabelle, spalte }) {
  // `ctid` statt des Primaerschluessels: der heisst in jeder Tabelle anders.
  const { rows } = await db.query(
    `SELECT ctid::text AS zeile, ${spalte} AS wert FROM ${tabelle} WHERE ${spalte} IS NOT NULL`
  );
  return rows.filter(z => lies(z.wert) === null);
}

async function unlesbareWerte() {
  let anzahl = 0;
  for (const ort of SPALTEN) {
    anzahl += (await unlesbareZeilen(ort)).length;
  }
  return anzahl;
}

/**
 * @param {string} altesGeheimnis das `jwt_secret` des Geraets, von dem der Stand ist
 */
async function schluessleUm(altesGeheimnis) {
  let umgeschluesselt = 0;
  let unlesbar = 0;
  for (const ort of SPALTEN) {
    for (const { zeile, wert } of await unlesbareZeilen(ort)) {
      const klartext = lies(wert, altesGeheimnis);
      if (klartext === null) {
        unlesbar += 1;
        continue;
      }
      // Nur, wenn sich die Zeile seit dem Lesen nicht geaendert hat.
      const { rowCount } = await db.query(
        `UPDATE ${ort.tabelle} SET ${ort.spalte} = $1 WHERE ctid = $2::tid AND ${ort.spalte} = $3`,
        [encryptToken(klartext), zeile, wert]
      );
      umgeschluesselt += rowCount;
    }
  }
  return { umgeschluesselt, unlesbar };
}

module.exports = { unlesbareWerte, schluessleUm, SPALTEN };
