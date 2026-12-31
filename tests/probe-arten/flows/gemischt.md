---
name: gemischt
beschreibung: Erst eine Freigabe, dann ein Schritt mit Modell; ohne KI darf nicht einmal die Freigabe entstehen (J73).
arten: [autonom]
werkzeuge: [freigabe_anfordern, subagent]
rollen:
  - name: schreiber
    ergebnis: { felder: [text] }
    prompt: Du schreibst genau einen kurzen Satz. Antworte als JSON mit dem Feld text.
schritte:
  - name: freigeben
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter:
      titel: Darf nie bei jemandem liegen
      zusammenhang: Ohne KI startet dieser Flow nicht.
      frist_minuten: 60
  - name: schreiben
    typ: subagent
    rolle: schreiber
    auftrag: 'Gib genau dieses JSON aus: <<<{"text": "Fertig."}>>>'
grenzen:
  zeitlimit_s: 600
---

Gib den Satz aus den Schritten unverändert wieder.
