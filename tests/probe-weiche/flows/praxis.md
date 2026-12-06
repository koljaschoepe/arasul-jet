---
name: praxis
beschreibung: Folge-Flow im Zweig Praxis, die Reklamation geht an die Praxis zurueck (Abnahme J64).
argumente:
  - name: nummer
    typ: freitext
    pflicht: true
    beschreibung: Die Nummer der Reklamation
werkzeuge: [freigabe_anfordern]
schritte:
  - name: zurueckgeben
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter:
      titel: 'Praxis: Reklamation {{nummer}} an die Praxis zurückgeben'
      zusammenhang: Der Fehler liegt bei der Praxis. Die Reklamation {{nummer}} geht mit einer Begründung zurück.
grenzen:
  zeitlimit_s: 600
---

Die Reklamation {{nummer}} ist an die Praxis zurueckgegangen. Schreibe genau
einen Satz darueber. Keine Anrede, keine Erfindungen.
