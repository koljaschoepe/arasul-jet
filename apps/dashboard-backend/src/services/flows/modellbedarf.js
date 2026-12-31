/**
 * Braucht dieser Flow ein Modell? (J73) Die EINE Regel, nach der der Runner, die
 * Hinweise an den Administrator und die Oberflaeche gehen; dem Kit steht sie im
 * Kontrakt unter `ki.regeln`.
 *
 * JA, wenn eines davon stimmt:
 *   - er nennt keine `schritte`: dann fuehrt das Modell ihn
 *   - ein Schritt geht an eine Rolle (`typ: subagent`)
 *   - er schreibt ein Dokument (`ausgabe.format`): Text und Pruefschritt
 *     kommen vom Modell
 *
 * NEIN bei einer Kette nur aus Werkzeugen (Freigabe, Route, Dateien), auch mit
 * angehaengter Freigabe (`ergebnis_bestaetigen`). Rollen, an die kein Schritt
 * geht, zaehlen nicht: in einer Kette ruft sie niemand.
 *
 * Der Rumpf eines solchen Flows verlangt meist noch einen Satz zum Schluss. Mit
 * KI wird er wie immer geschrieben; ohne KI sind die Ausgaben der Schritte das
 * Ergebnis (`ergebnisOhneModell`).
 */

const { DOKUMENT_FORMATE } = require('./dokumentAusgabe');

/** @param {object} flow - die Definition, wie sie in `app_flows` steht */
function brauchtModell(flow) {
  const schritte = Array.isArray(flow?.schritte) ? flow.schritte : [];
  return (
    schritte.length === 0 ||
    schritte.some(s => s.typ !== 'werkzeug') ||
    DOKUMENT_FORMATE.has(flow.ausgabe?.format)
  );
}

/** Steht als Hinweis am Lauf: den Rumpf des Flows hat niemand ausgefuehrt. */
const HINWEIS_OHNE_MODELL =
  'An diesem Gerät ist keine KI eingerichtet. Das Ergebnis sind die Ausgaben der Schritte, ohne zusammenfassenden Text.';

/**
 * Das Ergebnis einer Kette ohne Modell: bei einem Schritt seine Ausgabe, sonst
 * jede unter dem Namen ihres Schritts.
 */
function ergebnisOhneModell(schritte, outputs) {
  if (schritte.length === 1) {
    return outputs[schritte[0].name] ?? '';
  }
  return schritte.map(s => `${s.name}: ${outputs[s.name] ?? ''}`).join('\n\n');
}

module.exports = { brauchtModell, ergebnisOhneModell, HINWEIS_OHNE_MODELL };
