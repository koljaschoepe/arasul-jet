/**
 * Wohin geht ein Modellaufruf? Die EINE Stelle, die das entscheidet (J67).
 *
 *   1. die Einstellung am Flow   ein Administrator hat genau diesen Flow auf
 *                                einen Anbieter gestellt (D4)
 *   2. lokale KI                 wenn sie auf diesem Geraet gewaehlt ist
 *   3. der Zugang des Geraets    `ki_zugang`, nur ohne lokale KI
 *   4. ein Satz, der sagt, was fehlt
 *
 * DAS GERAET WECHSELT NIE VON SELBST NACH DRAUSSEN. „Gewaehlt" heisst: der
 * Baustein ist eingeschaltet (`utils/bausteine.lokaleKiAn`), nicht: er
 * antwortet gerade. Faellt die lokale KI aus oder ist sie ueberlastet, scheitert
 * der Aufruf -- Punkt 3 wird dann nicht einmal gelesen. Daten gingen sonst aus
 * dem Haus, ohne dass jemand es entschieden hat.
 */

const { ServiceUnavailableError } = require('../../utils/errors');
const { lokaleKiAn } = require('../../utils/bausteine');
const kiZugang = require('./kiZugang');

const KEIN_MODELL =
  'Kein KI-Modell eingerichtet. Dieses Gerät hat keine lokale KI; ein Administrator trägt einen externen KI-Zugang ein.';
const KEIN_BILDMODELL =
  'Der externe KI-Zugang dieses Geräts nennt kein Modell für Bilder. Ein Administrator trägt eines ein.';

/**
 * @param {{flowExtern?: object|null, bild?: boolean}} [was]
 *   `flowExtern` der Zugang aus der Einstellung am Flow; `bild`, ob dieser
 *   Aufruf Bilder traegt
 * @returns {Promise<object|null>} der externe Zugang, oder `null`: lokal rechnen
 * @throws {ServiceUnavailableError} wenn weder lokal noch extern etwas da ist
 */
async function waehle({ flowExtern = null, bild = false } = {}) {
  if (flowExtern) {
    return flowExtern;
  }
  if (lokaleKiAn()) {
    return null;
  }
  const zugang = await kiZugang.fuerAufruf();
  if (!zugang) {
    throw new ServiceUnavailableError(KEIN_MODELL);
  }
  return bild ? fuerBilder(zugang) : zugang;
}

/**
 * Gibt es fuer diesen Flow ueberhaupt einen Weg zu einem Modell? Dieselbe Reihe
 * wie `waehle`, ohne zu werfen: ein Flow ohne KI-Schritt laeuft auch bei „nein"
 * (J73). Wie dort zaehlt „eingerichtet", nicht „antwortet gerade".
 */
async function vorhanden({ flowExtern = null } = {}) {
  return Boolean(flowExtern) || lokaleKiAn() || Boolean(await kiZugang.hole());
}

/**
 * Derselbe Zugang mit seinem Modell fuer Bilder. Die Einstellung an einem Flow
 * kennt nur EIN Modell, dort ist es die Wahl des Administrators.
 */
function fuerBilder(zugang) {
  if (zugang.quelle !== 'geraet') {
    return zugang;
  }
  if (!zugang.modellBild) {
    throw new ServiceUnavailableError(KEIN_BILDMODELL);
  }
  return { ...zugang, modell: zugang.modellBild };
}

/**
 * Der Zugang, mit dem eine Rolle rechnet, oder `null` fuer lokal.
 *
 * Nennt die Rolle ein eigenes Modell, meint das Paket eines DIESES Geraets --
 * solange es lokale KI gibt. Ohne sie gibt es das Modell nicht, und die Rolle
 * nimmt den Zugang ihres Laufs, damit dieselbe App ohne Aenderung laeuft.
 */
function fuerRolle({ rolle, extern = null, modellErzwungen = false }) {
  return rolle?.modell && !modellErzwungen && lokaleKiAn() ? null : extern;
}

module.exports = { waehle, vorhanden, fuerBilder, fuerRolle, KEIN_MODELL, KEIN_BILDMODELL };
