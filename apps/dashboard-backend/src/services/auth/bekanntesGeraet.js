/**
 * Der Browser, in dem sich ein Mensch schon einmal angemeldet hat (J75).
 *
 * Nach jeder gelungenen Anmeldung setzt das Geraet ein Cookie, das nur sagt:
 * „von hier kam dieses Konto schon herein". Es meldet niemanden an und ersetzt
 * weder Passwort noch Code. Es gibt diesem Browser einen eigenen Zaehler fuer
 * Fehlversuche (`anmeldeSchutz.js`), damit ihn das Raten anderer nicht trifft,
 * auch nicht hinter derselben Adresse.
 *
 * Der Wert ist signiert und steht in keiner Tabelle: `<konto>.<kennung>.
 * <ablauf>.<passwortmarke>.<signatur>`. Die Marke haengt am Passwort-Hash; nach
 * einem Passwortwechsel ist jeder Browser wieder unbekannt.
 */

const crypto = require('crypto');

const NAME = 'arasul_geraet_';
/** Nur die Anmeldung liest es; keine App bekommt es zu sehen. */
const PFAD = '/api/auth';
const TAGE = 180;
const DAUER_MS = TAGE * 24 * 60 * 60 * 1000;

function signiere(text) {
  const schluessel = crypto
    .createHmac('sha256', String(process.env.JWT_SECRET))
    .update('arasul-bekanntes-geraet')
    .digest();
  return crypto.createHmac('sha256', schluessel).update(text).digest('hex').slice(0, 32);
}

const passwortmarke = hash => signiere(`passwort:${hash}`).slice(0, 16);

function zerlege(wert) {
  const teile = typeof wert === 'string' ? wert.split('.') : [];
  if (teile.length !== 5) {
    return null;
  }
  const [konto, kennung, ablauf, marke, signatur] = teile;
  const soll = Buffer.from(signiere([konto, kennung, ablauf, marke].join('.')));
  const ist = Buffer.from(signatur);
  if (ist.length !== soll.length || !crypto.timingSafeEqual(ist, soll)) {
    return null;
  }
  return Number(ablauf) > Date.now() ? { konto, kennung, marke } : null;
}

/** Die Kennung dieses Browsers fuer diesen Menschen, oder `null`. */
function kennungFuer(cookies, { id, password_hash: hash }) {
  const teile = zerlege(cookies?.[`${NAME}${id}`]);
  return teile && teile.konto === String(id) && teile.marke === passwortmarke(hash)
    ? teile.kennung
    : null;
}

/**
 * Irgendeine gueltig signierte Kennung, ohne Datenbank: fuer die Drossel, die
 * vor der Anmeldung steht und den Menschen noch nicht kennt.
 */
function irgendeineKennung(cookies) {
  for (const [name, wert] of Object.entries(cookies || {})) {
    const teile = name.startsWith(NAME) ? zerlege(wert) : null;
    if (teile) {
      return teile.kennung;
    }
  }
  return null;
}

/** Name, Wert und Dauer des Cookies nach einer gelungenen Anmeldung. */
function cookieFuer({ id, password_hash: hash }, kennung = null) {
  const inhalt = [
    id,
    kennung || crypto.randomBytes(12).toString('hex'),
    Date.now() + DAUER_MS,
    passwortmarke(hash),
  ].join('.');
  return {
    name: `${NAME}${id}`,
    wert: `${inhalt}.${signiere(inhalt)}`,
    pfad: PFAD,
    dauerMs: DAUER_MS,
  };
}

module.exports = { kennungFuer, irgendeineKennung, cookieFuer };
