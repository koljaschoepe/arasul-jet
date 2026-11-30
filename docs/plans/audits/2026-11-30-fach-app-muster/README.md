# Fach-App nach einem Muster: Stufen, Board, Datensatz (J61, M7)

Stand: 30.11.2026. Gemessen an der Demo (`npm run demo:bauen`, `dist-demo/`)
gegen Klickentwurf 8 (`company/klickentwurf/arasul-klickentwurf.html`,
Abschnitte vom 27.11. und 30.11.2026 in `company/gestaltung.md`).

## Was gebaut ist

- **Bibliothek 6.1.0** (`packages/marken/`): `Board` mit `darfNach` (gesperrte
  Stufen stehen beim Ziehen blass und nehmen nichts an), Zurückgleiten, Mitrollen
  am Rand, eine schwebende Kopie der gezogenen Karte; `Stufenleiste` mit `aus`;
  neu `Kennzahlzeile`, `Datensatzkopf`, `Anhaenge`, `Notizen` (mit @).
- **Demo, alle fünf Fach-Apps** (`demo/apps/fachapp.tsx`): Übersicht mit
  Kennzahlzeile („offen“, „diese Woche“, „überfällig“) und Board, am Handy Liste
  mit Stufen; Karten nur mit Titel und Nummer; Ziehen frei auf jede Stufe;
  Stufen neben dem Ablauf (`AUS_STAENDE`) fragen nach dem Grund; wer nicht
  prüfen darf (`?rolle=mitarbeit`), kommt nicht an der Freigabe vorbei.
  Datensatz im Blatt: Stufenleiste, EINE Hauptaktion, Reiter „Daten | Anhänge |
  Notizen“, kein Verlauf. Liste mit Mehrfachauswahl und die Kacheln der alten
  Übersicht sind weg.
- **Schale**: „Neu aus jeder App“ merkt sich je Person, wo zuletzt angelegt
  wurde (oben die drei), und öffnet die App mit `?neu=1`; ein späterer Vorgang
  erbt dieses Ziel nicht.
- **Vertrag**: keine neue Kontraktfassung. Stufen stehen im Code der App
  (Änderung = neue Fassung = Admin schaltet live), `?neu=1` ist eine Regel wie
  `?freigabe=`. Begründung in `docs/features/APP-PAKET.md`, Abschnitt „„Neu“
  aus dem Plus und die Stufen einer Fach-App“.

## Messung

`node demo/abnahme.mjs` bei 360, 390, 768 und 1440 px, Deutsch und Englisch:
**alle acht Wege vollständig, kein Befund**. Je Fach-App: Kennzahlzeile, Board,
eine Karte mit **echten Zeiger-Ereignissen** gezogen (Maus über den Browser,
am Handy Berührung über CDP mit 520 ms Halten), eine Karte in die Stufe neben
dem Ablauf mit Grund, Anlegen über das Plus der Schale (`?neu=1`), Datensatz
mit Stufenleiste, höchstens einer Kapsel, Reitern und ohne Verlauf, Notiz mit
@, Anhang und PDF; dazu die Sperre hinter der Freigabe für Nicht-Prüfende und
die Stammdaten bis zum Angebot und zurück. Unit-Tests: `demo/apps/fachapp.test.ts`
(Stufen, Sperre, Kennzahlen), `Schale.test.tsx` (Gedächtnis von „Neu“),
`Fassung6.test.tsx` (Board).

## Zweiter Prüfer (Subagent, nur Bilder, Klickentwurf und Abschnitt)

| Runde | Urteil                       | Schwer                                                  | behoben                                                                                                                                                                                    |
| ----- | ---------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | mit schwerem Befund          | gezogene Karte am Rand des Boards abgeschnitten         | Kopie schwebt fest im Fenster; dazu kein zweites Plus im App-Kopf, Ablehnen als Verbotszeichen, sechs Stufen passen (Spalten ab 176 px), Daten als Liste Bezeichnung und Wert, „Zuständig“ |
| 2     | ohne schweren Befund         | keiner                                                  | Bild der offenen Grund-Frage, Bezeichnungen oben ausgerichtet                                                                                                                              |
| 3     | mit schwerem Befund, bedingt | Wortbruch ohne Trennstrich (Folge des Rats aus Runde 2) | Silbentrennung am Rechner, am Handy keine (eine Zeile mit Auslassung); „ist der Bruch behoben, ist es ohne schweren Befund“, behoben, Bild `nebeneinander/1440-hell-1-uebersicht.png`      |

Bewusst nicht geändert, vom Prüfer danach nicht mehr gewertet: die Auswahl
„Neu“ (Schale aus J60, abgenommen), der Schleier über dem Dock und die Höhe des
Blatts am Handy (Schale und Muster `Blatt`), Monospace für Nummern (Regel des
Repos). Leicht und offen: die Unterzeile der Angebote hat zwei Sätze, die Icons
im Datensatz stehen flach statt im Glaskreis.

## Bilder

`nebeneinander/`: links Klickentwurf 8, rechts Demo, je Ansicht
(1 Übersicht, 2 Datensatz, 3 Notizen, 4 Neu) bei 1920 (hell), 1440 und 390 px,
hell und dunkel. `abnahme/`: Ziehen (mit Maus und Finger), offene Grund-Frage,
angelegte Karte leuchtet, blasse Stufen für Nicht-Prüfende, Anhänge, Notizen,
Übersichten weiterer Fach-Apps.

## Offen

- **Werkstatt-App `angebot` am Orin** (Repo `arasul-werkstatt`): am 30.11.2026
  am Orin nicht ausgerollt und noch auf Bibliothek 4.1.0. Port auf 6.1.0 und das
  Muster ist ein eigener Schritt nach diesem PR; ohne ihn ist die Abnahme „am
  Orin an der Werkstatt-App angebot“ nicht belegt.
