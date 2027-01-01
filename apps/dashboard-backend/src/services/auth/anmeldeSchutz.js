/**
 * Fehlversuche der Anmeldung, gezaehlt je Konto UND Herkunft (J75).
 *
 * Die Herkunft ist die Adresse des Aufrufers, oder der Browser, in dem sich
 * dieser Mensch schon einmal angemeldet hat (`bekanntesGeraet.js`). Wer
 * woanders Passwoerter raet, verbraucht damit seine eigenen Versuche und nicht
 * die des Inhabers.
 *
 * GEZAEHLT WIRD VOR DER PRUEFUNG, in einer einzigen Anweisung: gleichzeitige
 * Versuche sehen sonst alle denselben alten Stand. Wer hereinkommt, loescht
 * seinen Zaehler; wer nur noch den Code schuldet, bekommt seinen Versuch
 * zurueck.
 */

const net = require('net');
const db = require('../../database');

/** Fuenf falsche Passwoerter oder Codes, dann 15 Minuten Ruhe fuer diese Herkunft. */
const ANMELDUNG = Object.freeze({ grenze: 5, minuten: 15 });

/**
 * Falsche Codes ueber ALLE unbekannten Herkuenfte eines Kontos zusammen. Sechs
 * Ziffern tragen nur, wenn niemand ueber viele Adressen raten kann. Gezaehlt
 * wird erst nach dem richtigen Passwort; ein bekannter Browser und ein
 * Wiederherstellungscode gehen daran vorbei, der Inhaber bleibt also nie draussen.
 */
const CODES_FREMD = Object.freeze({ grenze: 10, minuten: 60 });
const HERKUNFT_CODES_FREMD = 'codes-fremd';

/**
 * Die Herkunft einer Adresse. IPv6 zaehlt je /64: so viel bekommt ein einzelner
 * Anschluss, und einzelne Adressen daraus waeren beliebig viele Versuche.
 */
function herkunftVonAdresse(adresse) {
  const ip = String(adresse || '').replace(/^::ffff:(?=\d+\.)/i, '');
  if (net.isIPv6(ip)) {
    const [vorn, hinten = ''] = ip.split('%')[0].toLowerCase().split('::');
    const links = vorn ? vorn.split(':') : [];
    const rechts = hinten ? hinten.split(':') : [];
    const fehlt = Math.max(0, 8 - links.length - rechts.length);
    const voll = ip.includes('::') ? [...links, ...Array(fehlt).fill('0'), ...rechts] : links;
    const netz = voll.slice(0, 4).map(teil => (parseInt(teil, 16) || 0).toString(16));
    return `ip:${netz.join(':')}::/64`;
  }
  return `ip:${ip || 'unbekannt'}`;
}

const kontoVon = userId => `id:${userId}`;

/**
 * Einen Versuch verbrauchen. `false`, wenn diese Herkunft fuer dieses Konto
 * keinen mehr hat; ein abgewiesener Versuch verlaengert die Sperre nicht.
 */
async function verbrauche(konto, herkunft, { grenze, minuten }) {
  const { rows } = await db.query(
    `INSERT INTO public.anmelde_sperren AS s (konto, herkunft, fehlversuche, zuletzt)
     VALUES ($1, $2, 1, NOW())
     ON CONFLICT (konto, herkunft) DO UPDATE
       SET fehlversuche = CASE WHEN s.zuletzt < NOW() - make_interval(mins => $4::int)
                               THEN 1 ELSE s.fehlversuche + 1 END,
           zuletzt = NOW()
     WHERE s.fehlversuche < $3::int OR s.zuletzt < NOW() - make_interval(mins => $4::int)
     RETURNING fehlversuche`,
    [konto, herkunft, grenze, minuten]
  );
  return rows.length > 0;
}

/** Den eben verbrauchten Versuch zurueckgeben: er war kein Fehlversuch. */
async function gibZurueck(konto, herkunft) {
  await db.query(
    `UPDATE public.anmelde_sperren SET fehlversuche = GREATEST(fehlversuche - 1, 0)
      WHERE konto = $1 AND herkunft = $2`,
    [konto, herkunft]
  );
}

/** Angemeldet: der Zaehler dieser Herkunft faellt weg, und Altes gleich mit. */
async function vergiss(konto, herkunft) {
  await db.query(
    `DELETE FROM public.anmelde_sperren
      WHERE (konto = $1 AND herkunft = $2) OR zuletzt < NOW() - INTERVAL '1 day'`,
    [konto, herkunft]
  );
}

/** Alle Sperren eines Kontos aufheben (neues Passwort, Hilfe am Geraet). */
async function hebeAuf(userId, client = db) {
  await client.query('DELETE FROM public.anmelde_sperren WHERE konto = $1', [kontoVon(userId)]);
}

module.exports = {
  ANMELDUNG,
  CODES_FREMD,
  HERKUNFT_CODES_FREMD,
  herkunftVonAdresse,
  kontoVon,
  verbrauche,
  gibZurueck,
  vergiss,
  hebeAuf,
};
