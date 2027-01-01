/**
 * Was im oeffentlichen Betrieb zusaetzlich gilt (`./arasul zugang oeffentlich`).
 *
 *   Startpasswort (J75)    Wer noch das Passwort eines anderen hat, erreicht nur
 *                          die Wege seines Wechsels.
 *   Zweiter Faktor (J71)   Ein Administrator ohne ihn erreicht nur die Wege der
 *                          Einrichtung. Niemand sperrt sich damit aus: die
 *                          Anmeldung geht, und danach steht dort die Einrichtung.
 *   Terminal, Ersteinrichtung (J71)   Beide sind zu (`services/terminal/`,
 *                          `routes/auth.js`).
 *
 * Ueberall sonst sperrt das Backend hier nichts.
 *
 * Gilt fuer jede Herkunft, nicht nur fuer Adressen von aussen: ueber einen Tunnel
 * sieht das Geraet nur die Adresse des eigenen Netzes. Schluessel (`aras_…`) und
 * Ausweise sind keine Sitzung und bleiben unberuehrt.
 */

/** Zur Abfrage eines Kontos aus `admin_users`, ohne Kurznamen fuer die Tabelle. */
const FAKTOR_SPALTE = `EXISTS (SELECT 1 FROM public.zweiter_faktor z
   WHERE z.user_id = admin_users.id AND z.aktiv_seit IS NOT NULL) AS zweiter_faktor`;

const IMMER = ['session', 'me', 'csrf', 'logout', 'logout-all'].map(w => `/api/auth/${w}`);

const SPERREN = [
  {
    gilt: user => user?.passwort_vom_admin === true,
    code: 'PASSWORT_WECHSEL_NOETIG',
    message: 'Bitte wählen Sie zuerst ein eigenes Passwort.',
    erlaubt: new Set([
      ...IMMER,
      '/api/auth/change-password',
      '/api/settings/password/dashboard',
      '/api/settings/password-requirements',
      // Name und Bild prueft man auf derselben Seite (`PasswortWechseln.tsx`).
      '/api/profil',
      '/api/profil/bild',
    ]),
  },
  {
    gilt: user => brauchtZweitenFaktor(user),
    code: 'ZWEITER_FAKTOR_PFLICHT',
    message: 'Bitte richten Sie zuerst den zweiten Faktor ein.',
    erlaubt: new Set([
      ...IMMER,
      '/api/auth/zweiter-faktor',
      '/api/auth/zweiter-faktor/einrichten',
      '/api/auth/zweiter-faktor/aktivieren',
    ]),
  },
];

function istOeffentlich() {
  return process.env.ARASUL_ZUGANG === 'oeffentlich';
}

/** Muss dieser Mensch den zweiten Faktor erst einrichten? */
function brauchtZweitenFaktor(user) {
  return istOeffentlich() && user?.role === 'admin' && user.zweiter_faktor !== true;
}

/**
 * Was dieser Mensch zuerst tun muss, oder `null`. Das Passwort kommt vor dem
 * zweiten Faktor: sonst richtete ihn jemand ein, der nur das Startpasswort kennt.
 */
function sperreVon(user) {
  return (istOeffentlich() && SPERREN.find(s => s.gilt(user))) || null;
}

/** Die Sperre, wenn sie fuer diesen Weg gilt, sonst `null`. */
function sperreFuer(user, req) {
  const sperre = sperreVon(user);
  return sperre && !sperre.erlaubt.has(String(req.originalUrl).split('?')[0]) ? sperre : null;
}

module.exports = { FAKTOR_SPALTE, istOeffentlich, brauchtZweitenFaktor, sperreVon, sperreFuer };
