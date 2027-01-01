/**
 * Wohin geht ein Modellaufruf? Die EINE Stelle, die das entscheidet (J67).
 *
 *   1. die Einstellung am Flow   ein Administrator hat genau diesen Flow auf
 *                                einen Anbieter gestellt (D4)
 *   2. lokale KI                 wenn sie auf diesem Geraet gewaehlt ist
 *   3. der Zugang des Geraets    `ki_zugang`, nur ohne lokale KI
 *   4. ein Satz, der sagt, was fehlt
 *
 * EIN WARTENDER LAUF BLEIBT, WO ER BEGANN (J79). Was ein Administrator
 * eintraegt, gilt fuer neue Laeufe; fuer die Wiederaufnahme nach einer Freigabe
 * entscheidet `waehleWeiter` nach dem, was beim Start festgehalten wurde.
 *
 * EIN FLOW OHNE KI-SCHRITT KOMMT HIER NICHT VORBEI (J77): `runFlow` fragt dann
 * nach keinem Weg, und nichts geht an einen Anbieter (`flows/modellbedarf.js`).
 *
 * DAS GERAET WECHSELT NIE VON SELBST NACH DRAUSSEN. „Gewaehlt" heisst: der
 * Baustein ist eingeschaltet (`utils/bausteine.lokaleKiAn`), nicht: er
 * antwortet gerade. Faellt die lokale KI aus oder ist sie ueberlastet, scheitert
 * der Aufruf -- Punkt 3 wird dann nicht einmal gelesen. Daten gingen sonst aus
 * dem Haus, ohne dass jemand es entschieden hat.
 */

const { ServiceUnavailableError, ConflictError } = require('../../utils/errors');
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

/** Der Server hinter einem Zugang: daran erkennt ein Lauf seinen Anbieter wieder. */
function serverVon(zugang) {
  return URL.canParse(zugang?.basisUrl) ? new URL(zugang.basisUrl).origin : null;
}

/**
 * Was ein Lauf sich beim Start merkt (`flow_runs.ki_weg`, Migration 225).
 *
 * @param {{extern: object|null, modell: string|null}} was `modell` null ohne
 *   `extern`: an diesem Lauf rechnet niemand
 */
function merkmal({ extern, modell }) {
  if (extern) {
    return { ort: 'extern', server: serverVon(extern) };
  }
  return modell ? { ort: 'lokal', modell } : { ort: 'ohne' };
}

/** Warum ein wartender Lauf anhaelt, statt an diesen Anbieter zu gehen. */
function bleibtHier(begonnen, anbieter) {
  const anfang =
    {
      lokal: 'Dieser Lauf hat mit der KI an diesem Gerät begonnen, und die gibt es nicht mehr.',
      extern: 'Dieser Lauf hat bei einem anderen KI-Anbieter begonnen.',
    }[begonnen?.ort] || 'Dieser Lauf hat nicht bei einem KI-Anbieter begonnen.';
  return `${anfang} An „${anbieter}“ geht er nicht von selbst. Bitte neu einreichen.`;
}

/**
 * Wohin rechnet ein Lauf nach seiner Freigabe weiter? (J79) Zu dem Anbieter, bei
 * dem er begann, sonst an diesem Geraet, sonst nirgends: dann haelt er mit einem
 * Satz an. Ist nichts festgehalten (`begonnen` null, ein Lauf aus einer frueheren
 * Fassung), gilt er als nicht bei einem Anbieter begonnen.
 *
 * @param {{flowExtern?: object|null, begonnen?: object|null}} was
 * @returns {Promise<object|null>} wie `waehle`
 * @throws {ConflictError} wenn nur noch ein Anbieter da ist, bei dem er nicht begann
 */
async function waehleWeiter({ flowExtern = null, begonnen = null }) {
  const seiner = zugang =>
    begonnen?.ort === 'extern' && Boolean(begonnen.server) && begonnen.server === serverVon(zugang);
  if (flowExtern && seiner(flowExtern)) {
    return flowExtern;
  }
  if (lokaleKiAn()) {
    return null;
  }
  const zugang = flowExtern ? await kiZugang.fuerAufruf() : await waehle();
  if (zugang && seiner(zugang)) {
    return zugang;
  }
  throw new ConflictError(bleibtHier(begonnen, (flowExtern || zugang).anbieter));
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

module.exports = {
  waehle,
  waehleWeiter,
  merkmal,
  fuerBilder,
  fuerRolle,
  KEIN_MODELL,
  KEIN_BILDMODELL,
};
