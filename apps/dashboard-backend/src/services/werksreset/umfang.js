/**
 * Was die drei Wege des Werksresets mitnehmen und was liegen bleibt (J81).
 *
 * EINE Liste fuer die Vorschau, den Bericht und die Oberflaeche. `weg` nennt die
 * Wege, die es loeschen; jeder andere Weg sagt, dass es bleibt. So kann keiner
 * etwas liegen lassen, ohne es zu nennen. Was in der Datenbank steht, ordnet
 * `tabellen.js` ein; hier stehen die Dinge, die ein Mensch kennt.
 */

const BESTAND = [
  { was: 'Personen, Zugänge, Apps und Einstellungen', weg: ['auslieferung', 'weitergabe'] },
  { was: 'Firmenordner mit allen Dateien', weg: ['weitergabe'] },
  {
    was: 'Sicherungen auf diesem Gerät, auch mit dem, was hier gelöscht wird',
    weg: ['weitergabe'],
  },
  {
    was: 'Änderungsprotokolle der Datenbank (WAL), in ihnen stehen gelöschte Zeilen noch einige Zeit',
    weg: ['weitergabe'],
  },
  { was: 'Zugang zum Ziel außer Haus, die Übertragung läuft weiter', weg: ['weitergabe'] },
  { was: 'Zertifikate, Geheimnisse und Sicherungsschlüssel', weg: ['weitergabe'] },
  { was: 'Lizenz dieses Geräts', weg: ['weitergabe'] },
  { was: 'Protokolldateien der Dienste und geladene Aktualisierungen', weg: ['weitergabe'] },
  { was: 'Terminal-Nutzer mit ihren Ordnern', weg: ['weitergabe'] },
  { was: 'Anmeldung am Fernzugriff (Tailscale)', weg: ['weitergabe'] },
  // Modelle haengen am Haken, nicht am Weg.
  { was: 'Heruntergeladene KI-Modelle', weg: [], modelle: true },
  { was: 'Kopien auf Datenträgern und am Ziel außer Haus', weg: [] },
  { was: 'Kopien des Firmenordners auf verbundenen Rechnern', weg: [] },
  { was: 'Betriebssystem mit Benutzerkonten, SSH-Zugängen und Systemprotokoll', weg: [] },
];

/** Was nach diesem Weg noch da ist, als Saetze fuer einen Menschen. */
function bleibt(weg, { modelleLoeschen = false, lokaleKi = true } = {}) {
  return BESTAND.filter(e => !e.weg.includes(weg))
    .filter(e => !e.modelle || (lokaleKi && !modelleLoeschen))
    .map(e => e.was);
}

/** Was dieser Weg ueber die Inhalte hinaus loescht. */
function geht(weg, { modelleLoeschen = false, lokaleKi = true } = {}) {
  return BESTAND.filter(e => e.weg.includes(weg) || (e.modelle && lokaleKi && modelleLoeschen)).map(
    e => e.was
  );
}

module.exports = { BESTAND, bleibt, geht };
