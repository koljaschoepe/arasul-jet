/**
 * Welche Bausteine faehrt dieses Geraet?
 *
 * EIN SCHALTER, NICHT ZWEI: ein Dienst mit `profiles:` faehrt hoch, wenn
 * `COMPOSE_PROFILES` sein Profil nennt, also ist genau das die Frage. Compose
 * reicht die Variable durch (`compose/compose.app.yaml`), auch leer.
 */

function profile() {
  return (process.env.COMPOSE_PROFILES || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

function profilAn(name) {
  return profile().includes(name);
}

/** Die Dienste des Bausteins, wie `KI_DIENSTE` in scripts/lib/lokale-ki.sh. */
const KI_DIENSTE = ['llm-service', 'embedding-service'];

/**
 * Lokale KI: laufen `llm-service` und `embedding-service` auf diesem Geraet?
 *
 * `false` heisst NICHT GEWAEHLT und ist kein Ausfall: kein Warten beim Start,
 * keine Warnung im Status. Fehlt die Variable ganz, laeuft das Backend
 * ausserhalb von Compose (Entwicklung, Tests); dann gilt der volle Umfang.
 */
function lokaleKiAn() {
  if (process.env.COMPOSE_PROFILES === undefined) {
    return true;
  }
  return profilAn('lokale-ki') || profilAn('*');
}

module.exports = { profilAn, lokaleKiAn, KI_DIENSTE };
