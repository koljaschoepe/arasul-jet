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
 * <ablauf>.<marke>.<signatur>`. Die Marke haengt am Passwort-Hash und am
 * zweiten Faktor: nach einem Passwortwechsel und nach dem Einschalten ist jeder
 * Browser wieder unbekannt, mit zweitem Faktor kennt das Geraet also nur
 * Browser, die schon einen Code gezeigt haben.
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

/** `faktor_seit`: `zweiter_faktor.aktiv_seit`, leer ohne zweiten Faktor. */
const markeVon = ({ password_hash: hash, faktor_seit: seit }) =>
  signiere(`passwort:${hash}:${seit ? new Date(seit).toISOString() : ''}`).slice(0, 16);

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
function kennungFuer(cookies, user) {
  const teile = zerlege(cookies?.[`${NAME}${user.id}`]);
  return teile && teile.konto === String(user.id) && teile.marke === markeVon(user)
    ? teile.kennung
    : null;
}

/**
 * Das Konto eines gueltig signierten Cookies, ohne Datenbank: fuer die Drossel,
 * die vor der Anmeldung steht. Das Konto und nicht die Kennung, denn davon gibt
 * jede Anmeldung eine neue, und jede waere ein eigener Zaehler.
 */
function kontoAusCookie(cookies) {
  for (const [name, wert] of Object.entries(cookies || {})) {
    const teile = name.startsWith(NAME) ? zerlege(wert) : null;
    if (teile) {
      return teile.konto;
    }
  }
  return null;
}

/** Name, Wert und Dauer des Cookies nach einer gelungenen Anmeldung. */
function cookieFuer(user, kennung = null) {
  const inhalt = [
    user.id,
    kennung || crypto.randomBytes(12).toString('hex'),
    Date.now() + DAUER_MS,
    markeVon(user),
  ].join('.');
  return {
    name: `${NAME}${user.id}`,
    wert: `${inhalt}.${signiere(inhalt)}`,
    pfad: PFAD,
    dauerMs: DAUER_MS,
  };
}

function setzeCookie(res, { name, wert, pfad, dauerMs }) {
  const sicher =
    process.env.NODE_ENV === 'production' || process.env.FORCE_SECURE_COOKIES === 'true';
  res.cookie(name, wert, {
    httpOnly: true,
    secure: sicher,
    sameSite: sicher ? 'strict' : 'lax',
    maxAge: dauerMs,
    path: pfad,
  });
}

module.exports = { kennungFuer, kontoAusCookie, cookieFuer, setzeCookie };
