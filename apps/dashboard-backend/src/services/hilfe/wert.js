/**
 * Was in den Export fuer die Hilfe darf (J85, 02.01.2027).
 *
 * KEIN FREIER TEXT. Geschwaerzt wird hier nichts: ein Muster fuer „Passwort"
 * oder „Name" findet nie alle. Umgekehrt geht es. Eine Zeile des Exports ist ein
 * fester Satz aus diesem Quelltext, und eingesetzt wird nur, was eine der
 * Funktionen hier geprueft hat: eine Zahl, ein Zeitpunkt, eine Fassung, ein Wort
 * aus einer festen Liste. `zeile` wirft bei allem anderen. Wer den Export
 * erweitert, kann also aus Versehen keinen Text aus dem Betrieb hineinlegen.
 */

const { InternalError } = require('../../utils/errors');

class Wert {
  #text;
  constructor(text) {
    this.#text = text;
  }
  toString() {
    return this.#text;
  }
}

const UNBEKANNT = new Wert('unbekannt');

/** Eine endliche Zahl, gerundet. */
function zahl(roh, stellen = 0) {
  if (roh === null || roh === undefined || roh === '') {
    return UNBEKANNT;
  }
  const n = Number(roh);
  return Number.isFinite(n) ? new Wert(n.toFixed(stellen)) : UNBEKANNT;
}

/** Ein Zeitpunkt auf die Minute, in UTC. */
function zeit(roh) {
  const d = roh ? new Date(roh) : null;
  return d && Number.isFinite(d.getTime()) && d.getUTCFullYear() > 2000
    ? new Wert(`${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`)
    : UNBEKANNT;
}

/** `1.2.3` oder die Form eines Deploys, `20270102-1a2b3c4`. Vier Teile waeren eine Adresse. */
function fassung(roh) {
  const t = String(roh ?? '').trim();
  return /^\d{1,4}(\.\d{1,4}){1,2}$/.test(t) || /^20\d{6}-[0-9a-f]{7,12}$/.test(t)
    ? new Wert(t)
    : UNBEKANNT;
}

/**
 * Ein Wort aus einer festen Liste. Ausgegeben wird der Eintrag der Liste, nie
 * der Wert von aussen; was nicht darin steht, heisst „anderes".
 *
 * @param {string[]|Record<string, string>} liste Woerter, oder Wort und Anzeige
 */
function ausListe(roh, liste, sonst = 'anderes') {
  const tafel = Array.isArray(liste) ? Object.fromEntries(liste.map(w => [w, w])) : liste;
  return new Wert(Object.hasOwn(tafel, String(roh)) ? tafel[String(roh)] : sonst);
}

/** Eine Zeile: fester Text, dazwischen nur gepruefte Werte. Selbst wieder ein Wert. */
function zeile(teile, ...werte) {
  return new Wert(
    teile.reduce((text, teil, i) => (i === 0 ? teil : text + geprueft(werte[i - 1]) + teil), '')
  );
}

/** Als Text, aber nur, was von hier kommt. */
function geprueft(w) {
  if (!(w instanceof Wert)) {
    throw new InternalError('Ein ungeprüfter Wert gehört nicht in den Export für die Hilfe.', {
      code: 'HILFE_EXPORT_WERT',
    });
  }
  return w.toString();
}

module.exports = { zahl, zeit, fassung, ausListe, zeile, geprueft };
