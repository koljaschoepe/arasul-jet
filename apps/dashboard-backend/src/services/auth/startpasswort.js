/**
 * Im oeffentlichen Betrieb kommt ein Startpasswort nicht weiter als bis zu
 * seinem Wechsel (J75).
 *
 * Ueberall sonst verlangt die Oberflaeche den Wechsel, und das Backend sperrt
 * nichts. Steht das Geraet mit `./arasul zugang oeffentlich` im Internet,
 * entscheidet das Backend: eine Sitzung mit Startpasswort erreicht nur die
 * Wege, die der Wechsel selbst braucht.
 *
 * Gilt fuer jede Herkunft, nicht nur fuer Adressen von aussen: ueber IPv6 oder
 * einen Tunnel sieht das Geraet nur die Adresse des eigenen Netzes. Schluessel
 * (`aras_…`) und Ausweise sind keine Sitzung und bleiben unberuehrt.
 */

const ERLAUBT = new Set([
  '/api/auth/session',
  '/api/auth/me',
  '/api/auth/csrf',
  '/api/auth/logout',
  '/api/auth/logout-all',
  '/api/auth/change-password',
  '/api/settings/password/dashboard',
  '/api/settings/password-requirements',
  // Name und Bild prueft man auf derselben Seite (`PasswortWechseln.tsx`).
  '/api/profil',
  '/api/profil/bild',
]);

/** Muss dieser Mensch erst sein Passwort wechseln, bevor irgendetwas geht? */
function mussErstWechseln(user) {
  return process.env.ARASUL_ZUGANG === 'oeffentlich' && user?.passwort_vom_admin === true;
}

/** Ist dieser Weg fuer diese Sitzung bis zum Wechsel zu? */
function wegIstZu(user, req) {
  return mussErstWechseln(user) && !ERLAUBT.has(String(req.originalUrl).split('?')[0]);
}

module.exports = { mussErstWechseln, wegIstZu };
