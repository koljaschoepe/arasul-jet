/**
 * Die Ausgaenge einer Weiche (J64, Kontrakt 16).
 *
 * Ein Freigabe-Schritt kann statt Ja/Nein zwei bis fuenf benannte Ausgaenge
 * tragen („Labor", „Praxis"). Rein und ohne Datenbank, damit dieselbe Regel
 * beim Einspielen (`schemas/flows.js`) und beim Anlegen der Anfrage
 * (`freigabeAnfragen.anfordern`) gilt.
 */

const { ValidationError } = require('../../utils/errors');

/** Hoechstens so viele Ausgaenge traegt eine Weiche, mindestens zwei (J64). */
const MIN_AUSGAENGE = 2;
const MAX_AUSGAENGE = 5;

/**
 * Die Kennung eines Ausgangs aus dem, was der Mensch liest: „Labor" -> `labor`,
 * „Zurück zur Klärung" -> `zurueck_zur_klaerung`. Der Flow schreibt die Worte,
 * die App liest die Kennung; beide bleiben stabil, solange die Worte es sind.
 */
function ausgangKennung(text) {
  return String(text)
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 31);
}

/**
 * Die Ausgaenge einer Weiche (J64, Kontrakt 16) pruefen und in die Form
 * bringen, in der sie an der Anfrage stehen: `[{name, bezeichnung}]`.
 *
 * Ein Eintrag ist das Wort, das der Mensch liest (`Labor`), oder ein Objekt
 * `{name, bezeichnung}`. Eine Zeichenkette mit Kommas gilt als Liste: so kommt
 * sie an, wenn ein Platzhalter sie eingesetzt hat. Ohne Ausgaenge (`null`) ist
 * die Anfrage eine Freigabe wie bisher, Ja/Nein ist der Sonderfall.
 *
 * @returns {{name:string, bezeichnung:string}[]|null}
 */
function ausgaengeAus(roh) {
  if (roh == null || roh === '') {
    return null;
  }
  let liste = roh;
  if (typeof liste === 'string') {
    liste = liste.split(',');
  }
  if (!Array.isArray(liste)) {
    throw new ValidationError(
      '"ausgaenge" ist eine Liste von zwei bis fünf Ausgängen, etwa [Labor, Praxis].'
    );
  }
  const ausgaenge = liste
    .map(e => {
      if (e && typeof e === 'object') {
        const bezeichnung = String(e.bezeichnung ?? e.name ?? '').trim();
        return { name: ausgangKennung(e.name ?? bezeichnung), bezeichnung };
      }
      const bezeichnung = String(e ?? '').trim();
      return { name: ausgangKennung(bezeichnung), bezeichnung };
    })
    .filter(a => a.bezeichnung !== '');
  if (ausgaenge.length < MIN_AUSGAENGE || ausgaenge.length > MAX_AUSGAENGE) {
    throw new ValidationError(
      `Eine Weiche hat zwei bis fünf Ausgänge, diese hat ${ausgaenge.length}. ` +
        'Für Ja/Nein "ausgaenge" weglassen: bestätigen oder ablehnen.'
    );
  }
  for (const a of ausgaenge) {
    if (!/^[a-z0-9]/.test(a.name)) {
      throw new ValidationError(
        `Ausgang "${a.bezeichnung}": daraus entsteht keine Kennung (Buchstaben oder Ziffern).`
      );
    }
    if (a.bezeichnung.length > 60) {
      throw new ValidationError(`Ausgang "${a.bezeichnung.slice(0, 60)}…": höchstens 60 Zeichen.`);
    }
  }
  const namen = ausgaenge.map(a => a.name);
  const doppelt = namen.find((n, i) => namen.indexOf(n) !== i);
  if (doppelt) {
    throw new ValidationError(`Der Ausgang "${doppelt}" steht zweimal da.`);
  }
  return ausgaenge;
}

module.exports = { ausgaengeAus, ausgangKennung, MIN_AUSGAENGE, MAX_AUSGAENGE };
