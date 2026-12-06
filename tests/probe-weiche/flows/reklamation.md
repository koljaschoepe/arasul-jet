---
name: reklamation
beschreibung: Eine Reklamation wird geprueft, Ausgang Labor oder Praxis (Abnahme J64, Fremdtest 11).
argumente:
  - name: nummer
    typ: freitext
    pflicht: true
    beschreibung: Die Nummer der Reklamation
werkzeuge: [freigabe_anfordern]
stufen:
  - name: pruefung
    bezeichnung: Prüfung
  - name: inhaber
    bezeichnung: Inhaber
schritte:
  - name: pruefen
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter:
      titel: Reklamation {{nummer}}, Labor oder Praxis?
      zusammenhang: Die Reklamation {{nummer}} ist erfasst. Liegt der Fehler beim Labor oder bei der Praxis?
      stufe: pruefung
      ausgaenge: [Labor, Praxis]
grenzen:
  zeitlimit_s: 600
---

Die Reklamation {{nummer}} ist geprueft. Schreibe genau einen Satz, welcher
Ausgang gewaehlt wurde; der Schritt nennt ihn. Keine Anrede, keine Erfindungen.
