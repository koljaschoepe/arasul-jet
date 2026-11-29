# Probelauf der Schleife am Orin, 29.11.2026

> Karte `schleife-abnahme-am-orin` (J47, M7). Probelauf mit Stellvertretern,
> **kein** Abnahmelauf: die zwei echten Läufe (echte Meldung des Inhabers, zwei
> Tage, einmal Codex) kann nur der Inhaber fahren. Ablauf und Kurzanleitung:
> [`docs/ops/SCHLEIFE_ABNAHME.md`](../../../ops/SCHLEIFE_ABNAHME.md).

`probe-j36-a` meldet, `probe-admin` arbeitet in der Werkstatt, App Probe
Cockpit (`probe-cockpit-1120`), Kit 0.91.0 (Kontrakt 15) im frischen Klon,
Agent Claude Code als `claude -p`, Chromium 1440 px, Thema dunkel.

| Zeit (Ortszeit) | Schritt                                                             | Ergebnis                                                            |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 18:01           | Vorbereitung: Bibliothek 5 → 6 (`marken --sync`), 3.2.0 test + live | live (erster Fund, siehe unten)                                     |
| 18:03           | `probe-j36-a` bekommt Live-Zugang (`POST /api/freigaben`)           | gesetzt (zweiter Fund)                                              |
| 18:03           | `vorher`                                                            | 12 von 12 grün                                                      |
| 18:03           | `melden` als probe-j36-a, Meldung 8 mit Rahmen                      | 7 von 7 grün                                                        |
| 18:04           | `/feedback` mit `claude -p` im Kit                                  | erst zweimal ohne Wirkung (dritter Fund), dann 84 s bis „umgesetzt“ |
| 18:07           | `eingang 8`                                                         | 8 von 8 grün                                                        |
| 18:08           | `live`: Test nach Live, Rückfrage, „Es läuft jetzt Fassung 3.2.1.“  | 8 von 8 grün                                                        |
| 18:09           | `nachher 8` mit Erwartung und Schlüssel                             | 14 von 14 grün                                                      |

Die Zeilen für das Cockpit: [`ergebnis.jsonl`](ergebnis.jsonl). Bilder: `01`
Icon, `02` Formular, `03` Bestätigung, `04` Eingang und Meldung, `06` Test
nach Live, Rückfrage, live, `09` live nachher.

## Funde

| Fund                                                                                                                                                     | Folge                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Probe-App stand auf Bibliothek 5, das Gerät liefert 6: das Kit weist ab                                                                                  | Vor jedem Lauf `vorher` und die Fassung der Bibliothek prüfen; Kurzanleitung nennt `marken --sync`                                     |
| `probe-j36-a` hatte keinen Zugang zur App                                                                                                                | Freigabe nötig; für den Inhaber entfällt das, er ist Entwickler und Eigentümer                                                               |
| `claude -p` im Kit-Klon ignoriert die erlaubten Befehle, solange der Ordner nicht als vertraut bestätigt ist, und hält jeden `node .ara/tools`-Aufruf an | Für Proben `--permission-mode bypassPermissions`; der Inhaber bestätigt den Ordner einmal interaktiv. Folgekarte fürs Kit (siehe PR „Offen“) |
| Das Ergebnis kannte weder Agent noch Laufart                                                                                                             | `motor` und `laufart` im Ergebnis ergänzt                                                                                              |
