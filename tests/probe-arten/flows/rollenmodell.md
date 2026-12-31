---
name: rollenmodell
beschreibung: Zwei Rollen, die ein Modell des Geräts nennen (Abnahme ohne lokale KI, J67).
argumente:
  - name: pruefung
    typ: freitext
    pflicht: true
    beschreibung: Was das feste Modell der zweiten Rolle antwortet, „HTTP 500" lässt sie scheitern
arten: [autonom]
werkzeuge: [subagent]
rollen:
  - name: leser
    modell: gemma4:e4b
    ergebnis: { felder: [betrag] }
    prompt: Du gibst die vorgegebenen Werte unverändert als JSON aus.
  - name: pruefer
    modell: gemma4:e4b
    ergebnis: { felder: [stimmt] }
    prompt: Du gibst die vorgegebenen Werte unverändert als JSON aus.
schritte:
  - name: lesen
    typ: subagent
    rolle: leser
    auftrag: 'Gib genau dieses JSON aus: <<<{"betrag": "12,50"}>>>'
  - name: pruefen
    typ: subagent
    rolle: pruefer
    auftrag: 'Gib genau das hier aus: <<<{{pruefung}}>>>'
grenzen:
  zeitlimit_s: 600
---

Nenne in einem Satz den Betrag aus den Schritten. Keine Erfindungen.
