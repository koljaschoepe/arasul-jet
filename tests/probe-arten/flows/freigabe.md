---
name: freigabe
beschreibung: Freigabe und danach eine Route der App, kein Schritt braucht ein Modell (Abnahme ohne KI, J73).
arten: [autonom]
werkzeuge: [freigabe_anfordern, route_aufrufen]
routen:
  - { methode: GET, pfad: /gesund, zweck: Zeigt, dass der Lauf nach der Freigabe weiterging }
schritte:
  - name: freigeben
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter:
      titel: Urlaub freigeben
      zusammenhang: Drei Tage im Juli. Bitte bestätigen oder mit einer Begründung ablehnen.
      frist_minuten: 60
  - name: nachsehen
    typ: werkzeug
    werkzeug: route_aufrufen
    parameter: { methode: GET, pfad: /gesund }
grenzen:
  zeitlimit_s: 600
---

Schreibe genau einen Satz darüber, wer freigegeben hat. Keine Erfindungen.
