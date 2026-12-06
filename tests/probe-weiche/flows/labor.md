---
name: labor
beschreibung: Folge-Flow im Zweig Labor, ueber 400 Euro zeichnet der Inhaber (Abnahme J64).
argumente:
  - name: nummer
    typ: freitext
    pflicht: true
    beschreibung: Die Nummer der Reklamation
werkzeuge: [freigabe_anfordern]
stufen:
  - name: inhaber
    bezeichnung: Inhaber
schritte:
  - name: zeichnen
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter:
      titel: 'Labor: Reklamation {{nummer}} über 400 Euro zeichnen'
      zusammenhang: Das Labor übernimmt die Reklamation {{nummer}}. Über 400 Euro zeichnet der Inhaber.
      stufe: inhaber
grenzen:
  zeitlimit_s: 600
---

Die Reklamation {{nummer}} ist im Labor gezeichnet. Schreibe genau einen Satz
darueber. Keine Anrede, keine Erfindungen.
