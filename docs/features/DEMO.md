# Demo ohne Gerät

> Stand: 30.11.2026, J46, J51, J54, J55, J58, J61 und J62 (M7). Das echte Frontend dieses Repos als
> statischer Bau mit gespielten Antworten statt Backend, kostenlos gehostet.
> Einstieg für Fremde ohne Gerät, verlinkt von der Website.
> Adresse: <https://arasul-demo.vercel.app> (Vercel-Projekt `arasul-demo`,
> Team `arasuls-projects`, Hobby-Tarif). `demo.arasul.de` ist vorgesehen,
> siehe [Eigene Adresse](#eigene-adresse).

## Was der Besucher sieht

Die produktive Anwendung eines erfundenen Metallbauers, der **Kerschner
Metallbau GmbH** in Grünfelden (62 Leute, Treppen, Geländer, Schweißbaugruppen;
wer sie ist, steht in [`demo/FIRMA.md`](../../apps/dashboard-frontend/demo/FIRMA.md)).
Angemeldet ist **Miriam Kerschner**, Betriebsleiterin, als **Entwickler und
Admin** (J55): sie verwaltet, baut und gibt frei. Wer die Demo ansieht, ist
der Käufer, und der baut und gibt frei; nur die Mitarbeitersicht zu zeigen
ließe ihn nicht verstehen, was er mit Arasul tut. Es gibt kein Band. Oben in
der Leiste steht das Logo der Firma, auf der Startseite ihr Name.

**Der Umschalter der Sicht** (J55) steht in den Einstellungen unter Profil
(Kasten „Sicht“) und im Menü „Demo“ (Dock, am Handy im Menü-Blatt):
„Entwickler und Admin“ oder „Mitarbeiterin“. Die Mitarbeiterin ist **Petra
Hagedorn** (Einkauf): sie hat Rolle Mitarbeiter, sieht in der Leiste nur die
Apps, die für sie freigegeben sind (Test nur als Testperson), keine
Verwaltung (die Adresse bleibt ohne Seite), keine Freigaben in „Für Sie“, in
der Werkstatt nur ihre eigenen Meldungen, und in den Fach-Apps kommt sie nicht
an der Freigabe vorbei. Die Sicht liegt im Zustand des Besuchs
(`DemoZustand.sicht`, Fassung 6) und übersteht ein Neuladen; „Zurücksetzen“
stellt die Admin-Sicht her.

**Die Verwaltung** (J55, `verwaltung.ts`, `betrieb.ts`) ist bedienbar:
_Personen_ (alle Konten mit Verwaltung und Werkstatt als Schalter, Anlegen mit
einmaligem Startpasswort, Sperren, neues Startpasswort, Löschen) mit den
_Rechten je App_ (Matrix Live, Test, keine Freigabe; was dort gesetzt wird,
bestimmt die Leiste der Mitarbeiterin), _Apps_ (je App Zustand, Fassungen mit
„Live schalten“ und Zurück, Personen), dazu die Bereiche Läufe,
Firmenordner, Modelle, System, Daten und Gerät mit erfundenen, ruhigen Zahlen
eines gesunden Geräts (nur lesend). Die Suche findet „Personen“ und die
übrigen Bereiche. Fremde Konten sind in der Matrix Namen aus
`firma.ts` (`konto !== false`).

**Die Sprache folgt dem Browser** (J62): Englisch nur, wenn die erste bekannte
Browsersprache Englisch ist, sonst Deutsch. Die Suche findet Apps, Befehle und Konto über die Namen beider Sprachen (`lib/sprache/suchtext.ts`: „Quotes“ wie „Angebote“, „settings“ wie „Einstellungen“). Verlauf, Stände und Abteilungen der Beispieldaten stehen im Englischen englisch; Namen von Firmen und Personen bleiben. Das Terminal ist in der Demo ausgeblendet (`entwickler: false` im Profil). Der Wächter `npm run sprache:pruefen` hält die Bildschirmleser-Texte (Kopfleiste, Hauptnavigation, Suche schließen, Aktionen). Wer in der Kapsel wählt, dem merkt
es der Browser (`localStorage`), und diese Wahl geht vor. Dieselbe Sprachschicht
wie am Gerät (`src/lib/sprache/`): die Quellen stehen deutsch im Code, Englisch
kommt aus einem Wörterbuch über dem fertigen DOM; die Fach-Apps und Dateien der
Demo sind selbst zweisprachig.

**Die Suche** (J58) findet auch Datensätze der Apps: die Route
`GET /apps/<id>/[test/]api/suche?q=&limit=` beantwortet `demo/suche.ts` aus dem
Bestand dieses Besuchs, in der Form des Geräts (`{ data: [{ titel, unterzeile,
art, pfad }] }`, höchstens zehn Treffer, unter zwei Zeichen leer). Gesucht wird
ohne Rücksicht auf Groß und Klein und Umlaute, auch in den Namen, auf die ein
Feld verweist.

**Sieben Apps**, jede mit eigenem Symbol: Angebote (`file-text`),
Wareneingang (`package-check`), Wartungsplan (`wrench`), Prüfprotokolle
(`clipboard-check`), Urlaubsanträge (`calendar-days`), Stammdaten
(`book-user`, J55) und die Werkstatt (`hammer`).

Die fünf Fach-Apps folgen **einem Muster** (J61, Klickentwurf 7 und 8):
Seitenkopf mit CSV-Export, darunter die Reiter _Übersicht_, _Kalender_ (nur
Urlaub und Wartung) und _Auswertung_. Die _Übersicht_ zeigt die Kennzahlen als
eine Zeile („offen“, „diese Woche“, „überfällig“ aus der Frist der App) und die
Stufen der App, am Rechner als **Board**, am Handy als Liste mit den Stufen als
Zwischenüberschrift; jede Karte nur mit Titel und Nummer, je Stufe acht und
„N weitere“. Karten lassen sich frei auf jede Stufe ziehen (Maus sofort, Finger
nach 400 ms); eine Stufe neben dem Ablauf („Abgelehnt“, „Reklamiert“,
„Nacharbeit“, `AUS_STAENDE` in `bestand.ts`) fragt nach dem Grund, wer nicht
prüfen darf, kommt nicht an der Freigabe vorbei (zum Ansehen:
`?rolle=mitarbeit` an der Adresse der App, etwa über `?ziel=`). Ein Klick öffnet
den **Datensatz** als Blatt (am Rechner daneben, am Handy von unten): Nummer und
Titel, die Stufenleiste, EINE Hauptaktion als Kapsel (bei einer Freigabe
„Freigeben“, Ablehnen als Icon mit Pflichtgrund), Bearbeiten, PDF, Drucken und
Löschen als Icons, darunter die Reiter _Daten_ (Felder als Liste, bei einer
Stufe neben dem Ablauf ihr Grund), _Anhänge_ (Raster, Datei anhängen, Foto
aufnehmen) und _Notizen_ (mit @ erwähnen). Einen Verlauf zeigt der Datensatz
nicht. „Neu“ kommt über das Plus der Schale: die App öffnet mit `?neu=1` beim
Formular, danach leuchtet die Karte im Board auf. Das Formular prüft
Pflichtfelder und fachliche Regeln (gültig bis nach dem Datum, Resturlaub,
Bestellnummer).

**Angebote mit Positionen** (J61): „Neu“ legt ein Angebot an wie im Fenster der
Website: Kunde aus der Liste, Betreff, mindestens eine Position mit Leistung,
Menge und Einzelpreis (zwei stehen bereit), darunter die laufende Summe netto,
Datum und Fälligkeit (gültig bis). Der Betrag folgt der Summe. Im Datensatz
zeigt der Reiter _Positionen_ die Tabelle mit Summe; Beispielangebote ohne
eingegebene Positionen zeigen drei, aus dem Betrag abgeleitet
(`positionenVon` in `bestand.ts`). Die PDF übernimmt die Positionen. Lieferungen
bleiben bei Artikel und Menge: eine Lieferung hat einen Artikel, Positionen
wären dort erfunden. Zahlen und Beträge stehen in der Schrift der Oberfläche
(ziffernbreit), nicht in Monospace. Am Handy (bis 768 px) haben Rückmelde-Icon,
Schalter und Knöpfe mindestens 44 px im Kasten selbst (`index.css`).

**Stammdaten** (J55): Kunden, Lieferanten, Maschinen und Personen als Reiter,
je Liste mit Suche und Sortierung, je Satz eine Einzelansicht mit drei
Kennzahlen (beim Kunden Umsatz, offene Angebote, Annahmequote), Feldern und
allen Vorgängen aus den fünf Fach-Apps. Kunde, Lieferant, Maschine und Person
in einem Vorgang sind Verweise dorthin; ein Vorgang in den Stammdaten öffnet
sich in seiner App; „Angebot anlegen" (Lieferung, Wartung, Urlaub) beginnt
dort mit dem Satz vorbelegt. Kunden, Lieferanten und Maschinen lassen sich
anlegen und ändern, alle Apps, die Startseite und die PDF übernehmen den
Stand (`stammUebernehmen` in `firma.ts`). Personen pflegt die Verwaltung.

**Beispieldateien**: an den Vorgängen hängen Angebot, Lieferschein,
Wartungs- und Prüfprotokoll, Urlaubsantrag als PDF und Zeichnung oder Foto als
einfache Zeichnung. Der Service Worker erzeugt sie beim Öffnen aus dem Eintrag
(`dokumente.ts`), mit dem Namen der Firma und dem Satz, dass alles erfunden ist.
Sie passen damit auch zu einem eben angelegten oder geänderten Eintrag.
Jeder Vorgang hat dazu sein Haupt-PDF unter `eintraege/<id>/pdf` (Angebot,
Lieferschein, Wartungs- und Prüfprotokoll, Antrag).

**Die Startseite der Mitarbeiterin** zeigt nur, was ihr freigegeben ist
(J55): `uebersicht.tsx` fragt `/api/apps/meine` und lädt, rechnet und zeigt nur
diese Apps. Kennzahlen, Schnellzugriffe, beide Diagramme, die Wochentabelle,
„Heute steht an“ und „Zuletzt geändert“ kommen aus freigegebenen Apps; fremde
Apps tauchen nirgends als Zahl oder Eintrag auf. Die Rechte im Konto (Verwaltung,
Werkstatt) wirken: `rechteVon` liest das Konto der Sicht, das eigene Konto der
Admin-Sicht lässt sich nicht herabsetzen. Die Fehlertexte der gespielten
Antworten (`fehler(…)`) stehen im Wörterbuch; `npm run sprache:pruefen` liest
sie aus den Quellen der Demo und schlägt bei einem ohne englische Fassung fehl.

**Die Startseite** ist die des Produkts (Gruß, „Für Sie" mit den Freigaben,
eine Kachel je App). Die Demo setzt zwei Teile dazu (`uebersicht.tsx`): unter
den Gruß Firma, Datum, Schnellzugriffe und sechs Kennzahlen über alle Apps mit
Verlauf; nach „Für Sie" zwei Diagramme über alle fünf Fach-Apps („Offen je
App" mit dem dringenden Teil, „Bewegung je Woche" über acht volle Wochen) und
die Auslastung der laufenden Woche (Termine, im Haus, Lieferungen, Wartungen,
Prüfungen, auslaufende Angebote je Tag, darunter wer abwesend ist); vor die
Kacheln „Heute steht an" und „Zuletzt geändert". Alle Zahlen kommen aus
demselben Bestand wie die Listen. Freigaben
in „Für Sie" öffnen den Vorgang in seiner App (`zeigt_freigaben`).

**Die Werkstatt** zeigt alle Rückmeldungen (14 aus der Firma), Angebote 1.5.0
(Rabatt) und Prüfprotokolle 1.9.0 (Nacharbeit mit Frist) warten in Test.
Live geschaltet, rechnet Angebote mit Rabatt.

**Der Hinweis auf die Demo** ist eine ruhige Zeile in der Kapsel oben rechts:
„Demo", „Kurz zeigen lassen", „Zurücksetzen" (fragt einmal nach), Deutsch
oder Englisch, „Zur Website". Unter 1180 px ist es ein Knopf „Demo" mit
demselben Menü aus Glas. Über einer App sitzt die Zeile in der Kapsel des
Rahmens, sonst schwebt sie allein an derselben Stelle; der Seitenkopf hält
den Platz frei. Seit Klickentwurf 8 (J60, 30.11.2026) steht „Demo“ am
Rechner als Eintrag im Dock, zurück zur Website geht es über das Glas-X unten
rechts. **Am Handy** gibt es weder Dock noch Glas-X: dieselben Punkte stehen
als Gruppe „Demo“ unten im Menü-Blatt oben links (`menueSetzen` in
`kapsel.ts`), neben den Seiten und Apps der Shell.

**Der geführte Weg** (`fuehrung.ts`) beginnt nur über „Kurz zeigen lassen".
Fünf Schritte: Startseite, „Für Sie", Angebote, Rückmeldung, Werkstatt. Eine
Karte aus Glas unten rechts, am Handy als Blatt von unten, ein ruhiger Rahmen
um die Stelle (kein Puls, gleitet in 200 ms, bei „weniger Bewegung" sofort).
„Zurück", „Weiter", „Beenden", Escape. Der Stand liegt in `sessionStorage`.

Alles, was der Besucher ändert, liegt in IndexedDB in seinem Browser und
übersteht ein Neuladen; „Zurücksetzen" stellt den Anfang her.

Nicht in der Demo: das Terminal (meldet „nicht eingeschaltet"), Flows und die
Schreibwege der Bereiche Firmenordner, Modelle, Daten und Gerät. Jeder Weg, den die Demo nicht kennt,
antwortet mit 404 und dem Satz „In der Demo nicht verfügbar".

## Wie sie gebaut ist

Alles liegt in `apps/dashboard-frontend/demo/`. Das Produkt weiß nichts davon:
kein Schalter in `src/`, kein Zweig im Code.

| Datei                                | Was                                                                                                                                                                                                                                                                                                               |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`, `start.ts`             | Eingang. Meldet den Service Worker an, wartet, bis er die Seite steuert, setzt Kapsel, Übersicht und Weg, lädt dann `src/index.tsx` unverändert                                                                                                                                                                   |
| `dienst.ts`                          | Service Worker, die **eine Schicht gespielter Antworten**. Fängt jede Anfrage an `/api/…` und an `/apps/<id>/(test/)api/…` ab, auch aus den iframes und von `<img>`. Zustand in IndexedDB                                                                                                                         |
| `antworten.ts`                       | Die Antworten als reine Funktion: die Plattform in den Formen des Backends, die Fach-Apps mit Einträgen, Stand, Freigabe, Dateien                                                                                                                                                                                 |
| `firma.ts`, `bestand.ts`, `daten.ts` | Die Firma (Personen, Kunden, Lieferanten, Maschinen, Artikel, Aufträge), die Einträge der fünf Apps, der Zustand mit Rückmeldungen und Fassungen                                                                                                                                                                  |
| `dokumente.ts`                       | PDF (kleiner Schreiber, Standardschriften) und SVG-Zeichnungen aus dem Eintrag                                                                                                                                                                                                                                    |
| `kapsel.ts`, `kapsel.css`            | Die Demo-Zeile in der Kapsel und die Gestalt des Wegs; Farben nur aus Tokens                                                                                                                                                                                                                                      |
| `uebersicht.tsx`, `uebersicht.css`   | Die Übersicht des Betriebs auf der Startseite                                                                                                                                                                                                                                                                     |
| `fuehrung.ts`                        | Der geführte Weg                                                                                                                                                                                                                                                                                                  |
| `verwaltung.ts`, `betrieb.ts`        | Die Verwaltung (J55): Personen, Freigaben je App, Apps, Sichtwechsel (`PUT /api/demo/sicht`); der Betrieb (System, Modelle, Läufe, Firmenordner, Sicherung, Lizenz) mit erfundenen Zahlen                                                                                                                         |
| `antwortform.ts`                     | `ok`, `fehler`, `jetzt`: die Formen einer gespielten Antwort                                                                                                                                                                                                                                                      |
| `suche.ts`                           | Die Suchroute der Apps (J58): Treffer aus dem Bestand, dieselbe Form wie am Gerät                                                                                                                                                                                                                                 |
| `../src/lib/sprache/`                | Die Sprachschicht des Produkts (J62), von der Demo mitbenutzt: `sprache.ts` (Wahl, Browser), `uebersetzen.ts` und `woerterbuch.ts` (Englisch über dem DOM, in Shell und Werkstatt)                                                                                                                                |
| `apps/`                              | Die fünf Fach-Apps und die Stammdaten: `fachapp.tsx` (die gemeinsame Form mit Reitern, Auswahl, Einzelansicht), `auswertung.tsx`, `kalender.tsx`, `druck.tsx`, je App eine Beschreibung ihrer Fachlichkeit, `stammdaten.tsx`; gebaut wie eine App aus dem Kit (React und `@marken` zur Laufzeit von `/marken/6/`) |
| `vite.config.ts`, `bauen.mjs`        | Der Bau nach `dist-demo/`; die Fach-Apps baut esbuild mit `/marken/6/` als außen                                                                                                                                                                                                                                  |
| `abnahme.mjs`                        | Die Abnahme mit Playwright                                                                                                                                                                                                                                                                                        |

Warum ein Service Worker und kein ausgetauschtes `fetch`: er erreicht auch
Bilder (`/api/rueckmeldungen/<id>/bild`) und die Apps im iframe, darunter die
Werkstatt mit ihrem eigenen `fetch`.

## Bauen und prüfen

```bash
cd apps/dashboard-frontend
npm run demo:bauen                       # nach dist-demo/, dist/ bleibt unberührt
npx vitest run demo src/lib/sprache      # Antworten, Suche und Wörterbuch
ARASUL_PLAYWRIGHT=<Ordner mit node_modules/playwright> \
  node demo/abnahme.mjs [--bilder <ordner>] [--protokoll <datei>]
ARASUL_DEMO_URL=https://arasul-demo.vercel.app node demo/abnahme.mjs   # gegen die Auslieferung
```

Die Abnahme geht je Sprache (der Browser meldet `de-DE` oder `en-US`) bei 360, 390, 768 und 1440 px durch die
Startseite, jede Fach-App (Kennzahlzeile und Board, Auswertung mit mindestens
drei Teilen, Kalender, eine Karte mit echten Zeiger-Ereignissen gezogen, am
Rechner mit der Maus, am Handy mit dem Finger über CDP und 400 ms Halten, eine
in die Stufe neben dem Ablauf mit Grund, ein Eintrag über das Plus der Schale
angelegt, der Datensatz mit Stufenleiste, einer Hauptaktion und drei Reitern
ohne Verlauf, eine Notiz mit @, ein Anhang und das PDF), die Sperre hinter der
Freigabe für Nicht-Prüfende, `?neu=1`, die Stammdaten (Kunde mit Vorgängen, zum Angebot und
zurück), die Werkstatt, die Einstellungen, den geführten Weg und
„Zurücksetzen". Sie ist rot bei waagrechtem Überlauf, einer fremden Herkunft
im Netzwerk, einer Anfrage an `/api/…`, die den Server erreicht, einem Fehler
in der Konsole, einem Band, „Sample" oder „Beispiel-Mitarbeiter", einem Weg,
der von selbst beginnt, und im Englischen bei einem deutschen Satz in Shell
oder Werkstatt. `--sammeln` gibt diese deutschen Reste als Liste aus,
`--sprache` und `--breite` grenzen den Lauf ein.
Passt der Chromium nicht zur Playwright-Fassung: `ARASUL_CHROMIUM=<Pfad>`.

Die CI baut die Demo im Job „Frontend" mit (`Demo bauen (J46)`); die Tests
unter `demo/` laufen mit Vitest.

## Ausliefern

**Aus der CI** (seit J51): `.github/workflows/demo.yml` baut nach jedem Merge
auf `main`, der Frontend, Werkstatt oder Bibliothek ändert (oder von Hand mit
`workflow_dispatch`), und legt `dist-demo/` als Produktion auf
`arasul-demo`. Danach fragt er die Adresse einmal ab („Steht die Demo?“).
Das Repo hat dafür das Geheimnis `VERCEL_TOKEN` (Team-Token des Teams
`arasuls-projects`, gesetzt am 02.12.2026, gültig bis 02.12.2027; erneuern
unter vercel.com › Account Settings › Tokens und im Repo unter Settings ›
Secrets › Actions, setzen kann es nur der Inhaber). Der Lauf liefert aus einer
Kopie von `dist-demo/` außerhalb des Repos aus (`$RUNNER_TEMP/demo`, ohne
`.vercel/` und ohne `package.json`, also ohne Fernbau) und nennt das Projekt
über `VERCEL_ORG_ID` und `VERCEL_PROJECT_ID`; so entsteht in Vercel kein
zweites Projekt. Fehlt das Geheimnis oder scheitert die Auslieferung, endet
der Lauf **rot** mit „Demo nicht ausgeliefert“, nie grün: `auftrag.py befunde`
zählt einen roten letzten Lauf wie einen roten Deploy. **Ein Handgriff ist
nach dem Merge nicht nötig.**

**Von Hand** nur, wenn die CI ausfällt oder das Token abgelaufen ist; immer aus
einer Kopie, nie aus `dist-demo/` selbst (der Bau löscht dort `.vercel/`, und
ein Deploy ohne Verknüpfung legt still ein Fremdprojekt `dist-demo` an):

```bash
cd apps/dashboard-frontend
npm run demo:bauen
rm -rf /tmp/demo && cp -R dist-demo /tmp/demo && rm -rf /tmp/demo/.vercel
cd /tmp/demo
VERCEL_ORG_ID=team_yPTWEB2NeJKTTWBTrz3JxxR1 \
VERCEL_PROJECT_ID=prj_RAyF3ag51Trbskt0udzO79u0Ylln \
vercel deploy --prod --yes
```

`dist-demo/vercel.json` bringt die Umschreibung von `/workspace/…` auf
`index.html` und eine CSP mit, die nur die eigene Herkunft erlaubt. Der Bau
legt kein Geheimnis ab; `.vercel/` ist ignoriert und wird nicht hochgeladen; der Bau schreibt es neu.
In der Ausgabe von `deploy` muss `Aliased https://arasul-demo.vercel.app` stehen.

**Das Gerät bleibt unberührt.** `demo/` und `dist-demo/` stehen in
`.dockerignore`; das Abbild des Frontends baut weiter aus `index.html` nach
`dist/`. Ein Merge mit Änderungen hier deployt wie jeder andere auf den Orin,
mit demselben Abbild.

## Eigene Adresse

`demo.arasul.de` ist nicht gesetzt (Stand 20.11.2026). Zwei Schritte von Hand:

1. Im Vercel-Dashboard, Projekt `arasul-demo`, Domains: `demo.arasul.de`
   hinzufügen (die CLI weist das mit `domain_not_owned` ab).
2. Bei Hetzner (DNS von `arasul.de`): `demo` als CNAME auf
   `cname.vercel-dns.com`.
