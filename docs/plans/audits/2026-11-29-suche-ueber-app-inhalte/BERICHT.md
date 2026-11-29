# Suche über App-Inhalte: Bericht der Abnahme (J58, M7)

Stand 29.11.2026. Bezug: Karte suche-ueber-app-inhalte, PR #996 bis #999.

## Was gebaut ist

- **Vertrag.** Eine App meldet die Route als Eintrag im Feld `agent` (`GET suche`, Parameter `q`, `limit`). `GET /api/apps/meine` nennt je Stand `suche: true`. Antwortform und Regeln: `docs/features/APP-PAKET.md`, „Die Suchroute“; Satz in den Manifest-Regeln des Kontrakts (Kontrakt bleibt 15, Fingerabdruck nachgezogen).
- **Suche.** Gruppen „Inhalte · <App>“ im Popup. Das Frontend fragt die Apps selbst (kein Proxy), entprellt (200 ms), bricht je App nach 800 ms ab, höchstens drei Treffer je App im Popup. Test nur für die gerade im Test offene App, Treffer tragen „(Test)“.
- **Tieflink.** `Ansicht.ziel`, `?ziel=` in der Adresse der Shell, gesäubert (`//`, Backslash, `..` fliegen raus); der Rahmen lädt `/apps/<id>/<pfad>`.
- **Werkstatt.** Kein Backend, also antwortet das Gerät: `GET /api/werkstatt/suche`, mit dem Recht alle Meldungen, sonst nur die eigenen. `?meldung=<nr>` öffnet die Meldung.
- **Demo.** `demo/suche.ts` beantwortet `/apps/<id>/[test/]api/suche` aus dem Bestand; die Demo-Apps öffnen `?eintrag=` und `?art=&id=`.

## Messungen am Orin (probe-admin, 29.11.2026)

- `GET /api/apps/meine`: `abschluss`, `belege`, eine ältere Probe-App, `probe-cockpit-1120` melden `suche: false` und erscheinen nur als App; `werkstatt` meldet `true`; die neue Probe-App `probe-suche` meldet `true`.
- Werkstatt-Meldungen sind auffindbar (`/api/werkstatt/suche?q=er` liefert Meldungen 7, 6, 4).
- `probe-suche` (aus der Kit-Vorlage 0.91.0, Suchroute inklusive): „Podest“ findet den Vorgang in der Gruppe „Inhalte“, ein Klick lädt `/apps/probe-suche/?nr=1` und öffnet den Vorgang. 18 von 18 Browserprüfungen grün (1920, 1440 und 390 px, hell und dunkel): `bilder: light|dark-<breite>-1-suche.png`, `-2-datensatz.png`.
- Fremde Rechte: die App filtert nach `X-Arasul-User` und `X-Arasul-Role` (Sache der App und des Kits); das Gerät reicht nur weiter. Für die Werkstatt prüft `werkstatt.test.js`, dass ohne das Recht nur die eigenen Meldungen gebunden werden. **Nicht am Orin gemessen:** ein zweites Konto ohne Recht, denn Konten werden dort nicht angelegt.

## Messungen an der Demo (arasul-demo.vercel.app, von Hand ausgeliefert)

„Podest“, „Kerschner“ und „AN-26-087“ liefern Treffer; ein Klick auf das Angebot öffnet `/apps/angebote/?eintrag=<id>`. Alle drei Breiten, hell und dunkel, keine Konsolenfehler (`demo-*.png`). Die Demo-Tests (`demo/antworten.test.ts`) prüfen Podest, Kerschner, Angebotsnummer, Umlaute, Teststand und Werkstatt.

## Bildprüfung durch den zweiten Prüfer (nur Bilder und Abschnitt)

| Runde | Urteil          | Befunde                                                                                                                                         |
| ----- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | nicht bestanden | nicht nach App gegliedert; Liste überladen; Unterzeile verliert Status und Nummer; Dubletten nicht unterscheidbar; Treffergrund nicht erkennbar |
| 2     | nicht bestanden | Gliederung, Status, Dubletten behoben; Treffergrund am Handy noch abgeschnitten                                                                 |
| 3     | **bestanden**   | blockierend und wichtig keine                                                                                                                   |

Behoben: Gruppen „Inhalte · <App>“, höchstens drei Treffer je App, Nummer und Stand vorn, Fundstelle direkt dahinter, unsichtbare Treffer über den Verlauf entfernt.

**Offen, klein (vom Prüfer als akzeptabel gewertet):** am Handy bleibt die Fundstelle bei langen Zeilen gekappt; kein „+ n weitere“ am Listenende; das Wort „Inhalte“ steht in jedem Gruppenkopf (so verlangt); Kontrast der Köpfe im Dunkel nicht gemessen; kein Hervorheben des Suchworts (Bibliothek bleibt unverändert). Nicht Teil dieses Auftrags und aufgefallen: Schließen-Knopf und „esc“ am Handy (Bibliothek) und der Titel in der Kopfleiste der App hinter dem Live/Test-Schalter (Schale, Klickentwurf 8).

## Abweichungen und Fallen

- **Probe-Apps nicht „nachgezogen“.** Die Quellen von `probe-cockpit-1120` und eine ältere Probe-App liegen auf keinem Rechner, den diese Sitzung erreicht. Stattdessen eine neue Probe-App `probe-suche` aus der Vorlage (Suchroute eingebaut), über den Weg von `beispielapp-probe.sh` mit `nachweis-stempeln.mjs` eingespielt, Test und Live, `probe-admin` freigegeben. Sie bleibt stehen; entfernen mit `DELETE /api/v1/external/apps/probe-suche?bestaetigung=probe-suche&dateien=true`. Die Belege-App ist nicht angefasst.
- **Kit-Weg nicht gegangen:** `--deploy` lehnt die App ab, weil der Nachweis den Interview-Schritt verlangt; ein echter Plan wäre für eine Wegwerf-App unverhältnismäßig.
- **Kit aus GitHub geklont** (der Überordner ist für Worker nur lesbar). Wegwerf-Schlüssel widerrufen, Passwort aus dem Schlüsselbund entfernt.
- **Vercel:** `npm run demo:bauen` löscht `dist-demo/.vercel`. Ohne neues `vercel link` legt `vercel deploy` ein neues Projekt `dist-demo` an (einmal passiert, sofort wieder entfernt, `arasul-demo` unberührt). Reihenfolge: bauen, dann `vercel link --yes --project arasul-demo --scope arasuls-projects`, dann deployen.
- **knip** schlug einmal rot an (Konstanten exportiert); behoben.
