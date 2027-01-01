/**
 * Einmalcodes nach RFC 6238 (TOTP) auf RFC 4226 (HOTP), ohne fremdes Paket:
 * SHA-1, sechs Ziffern, 30 Sekunden. Das ist, was jede Authenticator-App kann;
 * andere Werte ignorieren manche stillschweigend.
 */

const crypto = require('crypto');

const SCHRITT_S = 30;
const ZIFFERN = 6;
/** Ein Schritt davor und danach: gleicht die Uhr des Telefons aus. */
const TOLERANZ = 1;
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32(bytes) {
  let bits = 0;
  let wert = 0;
  let text = '';
  for (const byte of bytes) {
    wert = (wert << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      text += BASE32[(wert >>> bits) & 31];
    }
    wert &= (1 << bits) - 1;
  }
  return bits > 0 ? text + BASE32[(wert << (5 - bits)) & 31] : text;
}

function ausBase32(text) {
  let bits = 0;
  let wert = 0;
  const bytes = [];
  for (const zeichen of text) {
    wert = (wert << 5) | BASE32.indexOf(zeichen);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((wert >>> bits) & 255);
    }
    wert &= (1 << bits) - 1;
  }
  return Buffer.from(bytes);
}

/** Ein neues Geheimnis, 160 Bit (RFC 4226, Abschnitt 4), als Base32. */
function neuesGeheimnis() {
  return base32(crypto.randomBytes(20));
}

function codeFuer(geheimnis, zaehler) {
  const puffer = Buffer.alloc(8);
  puffer.writeBigUInt64BE(BigInt(zaehler));
  const hmac = crypto.createHmac('sha1', ausBase32(geheimnis)).update(puffer).digest();
  const versatz = hmac[hmac.length - 1] & 15;
  const zahl = hmac.readUInt32BE(versatz) & 0x7fffffff;
  return String(zahl % 10 ** ZIFFERN).padStart(ZIFFERN, '0');
}

const zaehlerJetzt = (jetzt = Date.now()) => Math.floor(jetzt / 1000 / SCHRITT_S);

/**
 * Der Zeitschritt, zu dem dieser Code gehoert, oder `null`. Nur Schritte NACH
 * `letzter` zaehlen; der Aufrufer schreibt den gefundenen zurueck.
 */
function findeZaehler(geheimnis, code, { letzter = 0, jetzt = Date.now() } = {}) {
  const eingabe = Buffer.from(String(code));
  const mitte = zaehlerJetzt(jetzt);
  let treffer = null;
  for (let z = mitte - TOLERANZ; z <= mitte + TOLERANZ; z += 1) {
    const soll = Buffer.from(codeFuer(geheimnis, z));
    const gleich = eingabe.length === soll.length && crypto.timingSafeEqual(eingabe, soll);
    if (gleich && z > Number(letzter) && treffer === null) {
      treffer = z;
    }
  }
  return treffer;
}

/** Die Adresse, die eine Authenticator-App aus dem QR-Code liest. */
function otpauthAdresse({ geheimnis, konto, aussteller }) {
  const name = `${encodeURIComponent(aussteller)}:${encodeURIComponent(konto)}`;
  return (
    `otpauth://totp/${name}?secret=${geheimnis}&issuer=${encodeURIComponent(aussteller)}` +
    `&algorithm=SHA1&digits=${ZIFFERN}&period=${SCHRITT_S}`
  );
}

module.exports = { neuesGeheimnis, codeFuer, zaehlerJetzt, findeZaehler, otpauthAdresse, base32 };
