# Struktur von `apps/dashboard-frontend/src/`

> Stand: 2026-12-29, unverändert aus `apps/dashboard-frontend/CLAUDE.md`
> hierher verschoben (nur Großschrift geglättet). Der Code gewinnt.
> Bekannt veraltet: seit J60 (30.11.2026) heißt die Schale `SchalenKopf`,
> `SchalenDock` und `Suche`; `ActivityBar` und `Befehlspalette.tsx` gibt es
> nicht mehr, die Abschnitte dazu beschreiben den Stand davor.

Der ausführliche Baum: was in welchem Ordner liegt und warum. Die Regeln, wohin
neuer Code gehört, stehen in
[`apps/dashboard-frontend/CLAUDE.md`](../../apps/dashboard-frontend/CLAUDE.md#folder-convention).
Pfade ohne Wurzel sind relativ zu `src/`.

```
src/
  features/        Domain-organized UI. One folder per top-level route.
    einstellungen/ Die persönlichen Einstellungen, für alle gleich (M5, Ansicht
                   `settings`, das Zahnrad der Aktivitätsleiste): vier Abschnitte Profil (`ProfilFormular.tsx`:
                   Vorname, Nachname, Funktion, Kürzel, Bild), Passwort
                   (`PasswordManagement.tsx`), Angemeldete Rechner (die Ausweise
                   der Person, „abmelden" widerruft; erzeugt wird im Browser
                   nie einer, `useAusweise.ts`; im Blatt aus dem Seitenkopf die Anleitung zum Verbinden
                   eines Rechners mit einem Befehl zum Kopieren,
                   `RechnerVerbinden.tsx`) und Erscheinungsbild (System,
                   hell, dunkel; `useTheme` löst `system` selbst auf). Gebaut
                   wie die Verwaltung (Karte jet-rahmen-einheitlich,
                   07.10.2026): `Bereichsrahmen` mit der Leiste „Einstellungen"
                   (Gruppen Konto und Darstellung), je Bereich eine Seite mit
                   eigenem Kopf, Adresse `/workspace/settings/<bereich>`
                   (`profil`, `passwort`, `rechner`, `erscheinungsbild`,
                   `Ansicht.bereich`). Unter 900 px steht „Abmelden" als
                   letzter Eintrag dieser Leiste (`workspace-abmelden`), weil
                   es dort keine Fußzeile gibt.
    settings/      Die **Verwaltung** (Ansicht `verwaltung`, nur für den
                   Admin; der Ordnername ist alt). Gebaut wie eine App
                   (`Settings.tsx`): links die Leiste „Verwaltung" aus dem
                   Muster `Seitenleiste` über `components/Bereichsrahmen.tsx`
                   (Gruppen Arbeit und Betrieb, `gruppe` in `sections.tsx`;
                   unter 900 px ein Blatt; der Knopf dafür sitzt seit J50 im
                   `Kopf` jeder Seite über `KopfVorne`), daneben der
                   Bereich, ohne zweite Reiterstufe. Dieselbe Leiste tragen
                   die Einstellungen und jede App. Der Bereich steht in der Ansicht des
                   Workspace-Stores und damit in der Adresse
                   (`/workspace/verwaltung/<bereich>[/<abschnitt>]`); alte
                   `?tab=`-Adressen bildet die Shell darauf ab.
                   `sections.tsx` ist die eine Liste der acht Bereiche aus
                   `frontend.md`, in dieser Reihenfolge: Personen, Apps,
                   Läufe, Firmenordner, Modelle, System, Daten, Gerät. `bereichAusAdresse` bildet
                   die gestrichenen Adressen ab: `privacy`,
                   `system/sicherung`, `system/werksreset` auf Daten;
                   `general`, `security`, `lizenz`, `remote-access`,
                   `system/updates` auf Gerät mit dem Abschnitt; `ki` auf
                   Modelle (den Bereich KI gibt es nicht mehr, der
                   Administrator ändert keine Prompts).
                   - **System** (`../system/SystemSettings.tsx`): ein Satz
                     aus `/api/ops/overview` („Alles läuft.“ oder was nicht
                     stimmt), Prozessor, Speicher und Platte als drei
                     Zahlen aus derselben Antwort, darunter Dienste und
                     Selbstheilung zugeklappt (`Accordion`, nur Offenes ist
                     gemountet; `/workspace/verwaltung/system/selfhealing`
                     kommt aufgeklappt an).
                   - **Gerät** (`GeraetSettings.tsx` + `geraet/`, M5):
                     Unternehmen als Text mit Logo, das Formular erst auf
                     „Bearbeiten“ (`Unternehmen.tsx`, `useUnternehmen.ts`;
                     gelesen aus `useGeraetMarke`, damit Anmeldeseite,
                     Leiste und Verwaltung denselben Stand zeigen);
                     Aktualisierung mit einem Knopf und Bestätigung
                     (`Aktualisierung.tsx`, holt selbst, sichert vorher; der
                     Weg „Paket von Hand“ ist weg, er brauchte `docker` im
                     Backend-Container); Lizenz mit drei Zahlen, Einspielen
                     im Dialog, Fingerabdruck aufgeklappt (`Lizenz.tsx`,
                     `useLizenz.ts`); Fernzugriff als Schalter mit Adresse,
                     Einschalten im Dialog, Ausschalten mit Rückfrage,
                     Gerätezertifikat bei den Adressen, Technik aufgeklappt
                     (`Fernzugriff.tsx`, `sitzungUeberFernzugriff.ts`);
                     „Über Arasul“ als Fußzeile (`UeberArasul.tsx`). Die
                     Fassung steht einmal, bei der Aktualisierung. Der
                     Abschnitt aus der Adresse rollt in Sicht.
                   - **Läufe** (`LaeufeSettings.tsx` + `laeufe/`, M5): die eine
                     Stelle für Läufe, über alle Apps (`GET /api/laeufe`).
                     Filter App, Ergebnis, Person (auch „Ohne Person":
                     Zeitplan, Ereignis) und Zeitraum (`LaeufeFilter.tsx`,
                     `useLaeufe.ts`); sie stehen als Abfrage in der Adresse
                     (`Ansicht.filter`, `laeufeFilterSaeubern` im Store), der
                     Abschnitt ist die Nummer eines Laufs
                     (`/workspace/verwaltung/laeufe/<nr>`, `LaufSeite.tsx`).
                     Fehler und „nicht übergeben" stehen oben (das Gerät
                     sortiert). Eine Zeile (`LaufZeile.tsx`) klappt auf, mehrere
                     zugleich, und zeigt `LaufDetail` aus
                     `apps/LaufAnsicht.tsx`: Schritte bis zu Ein- und Ausgabe,
                     Freigaben mit Vorschlag und Änderung, Auslöser, Person.
                     Abbrechen (`LaufAktionen.tsx`) gilt für jeden Lauf. Die
                     Seite einer App zeigt keine Liste, nur den Weg hierher.
                   - **Daten** (`DatenSettings.tsx` + `daten/`, M5): alles,
                     was mit den Daten des Geräts geschieht, an einer Stelle.
                     Oben die Sicherung (`features/system/sicherung/`: SSD,
                     letzte Sicherung, jetzt sichern, Stände, zurückholen),
                     dann Auskunft und Export nach DSGVO je Person
                     (`Auskunft.tsx`, `useDaten.ts`; „Meine Daten
                     exportieren" gibt es in den Einstellungen nicht, sie sind
                     nur persönlich), abgesetzt in einem Rahmen „Löschen und
                     Zurücksetzen" Person löschen (`PersonLoeschen.tsx`,
                     Name eintippen) und Werksreset (`Werksreset.tsx`,
                     Gerätename eintippen). Rot ist im Ruhezustand nur dieser
                     Rahmen (`DatenSettings.test.tsx` misst es). Löschen
                     steht in keiner anderen Liste, auch nicht unter Personen.
                   - **Modelle**: `features/modelle/`, von der Shell als
                     Slot `modelle` hereingereicht.
                   - **Apps** (`AppsSettings.tsx` + `apps/`): Liste mit
                     einem Satz je App und höchstens dem Tag „(Test)"; je
                     App genau eine Seite (`AppAnsicht.tsx`, M5, Adresse
                     `/workspace/verwaltung/apps/<kennung>` über
                     `abschnitt`) mit den Blöcken in fester Reihenfolge:
                     Zustand (`AppZustand.tsx`), Fassungen mit Live
                     schalten und zurück (`AppStaende.tsx`,
                     `LiveSchaltenDialog.tsx`, Technik aufgeklappt),
                     Personen mit Testpersonen (`AppPersonen.tsx`),
                     Freigabestufen (`AppStufen.tsx`), Flows mit Schalter
                     „aktiv", Art, Auslöser und Schritten
                     (`AppFlows.tsx`, Datei in `FlowAnsicht.tsx`, Modell
                     in `ModellDialog.tsx`), Verbindungen lesbar benannt
                     (`AppVerbindungen.tsx`, `useVerbindungen.ts`, rot nur
                     bei `stoerung`), Rückmeldungen mit dem Schalter
                     „Bildschirmfotos an den Agenten“ (`AppBilderAnAgenten.tsx`,
                     J43, Vorgabe aus); darunter ein Weg zu den Läufen
                     dieser App (Bereich Läufe, App als Filter), auf „Zeigen" KI-Aufrufe, Protokoll
                     (`Aufklappen.tsx`). Abfragen/Mutationen in
                     `apps/useAppVerwaltung.ts`. Apps, Flows und
                     Verbindungen gibt es nirgends sonst in der Oberfläche
                     (die Tabelle Apps unter Personen schaltet dieselben
                     Freigaben). `features/apps/` ist die Nutzer-Sicht —
                     zwei Ordner, zwei Fragen, dasselbe Wort.
                   - **Rückmeldungen** gibt es hier nicht mehr (J42 bis
                     J44): gelesen und bearbeitet werden sie in der
                     Werkstatt (bis J52 Entwickler-Cockpit), der
                     mitgelieferten App unter `apps/werkstatt/` (eigener
                     Bau, Tests fährt `vitest` dieses Ordners mit,
                     `npm run lint` ebenso). Jeder sieht dort seine
                     eigenen Meldungen mit Stand, wer das Recht in der
                     Werkstatt hat (Schalter „Werkstatt" unter Personen,
                     Kennzeichen `entwickler`), alle. Die alte Adresse
                     landet bei den Apps.
                   - **Personen** (`PersonenSettings.tsx` +
                     `personen/`, M5; ersetzt den Reiter „Mitarbeiter",
                     Tieflink bleibt `?tab=benutzer`): Liste mit Bild und
                     Namen, Anlegen mit Vorname/Nachname/E-Mail
                     (`PersonAnlegenDialog.tsx`), Startpasswort einmal als
                     Text oder Zettel (`StartpasswortDialog.tsx`), Sperren,
                     Schalter „Verwaltung" (der letzte Admin bleibt, das
                     Backend weist ab), Schalter „Werkstatt" (das Recht in
                     der Werkstatt samt Terminal, J52), Freigaben der Apps als Tabelle mit fester
                     erster Spalte (Schalter, `FreigabeMatrix.tsx`). Die Stufen
                     auf Ordnern stehen nicht hier, sondern einmal im Bereich
                     Firmenordner (eine Stelle je Funktion).
                     `usePersonen.ts`, `useAppFreigaben.ts` — Liste nach jedem
                     Ausgang entwerten, auch nach Fehler. Das eigene Profil
                     (`features/einstellungen/`) trägt Vorname, Nachname,
                     Funktion, Kürzel, Bild; die erste Anmeldung zeigt Name
                     und Bild zum Prüfen (`PasswortWechseln`).
                   - **Firmenordner** (`FirmenordnerSettings.tsx` +
                     `firmenordner/`, M5): der Baum der zwei Ebenen
                     (`OrdnerBaum.tsx`, ein `Accordion`, eine Zeile je Ordner
                     mit Art und Zahl der Personen, keine Adressen). Ein Klick
                     klappt auf: die Stufen je Person (`RechteJeOrdner.tsx`,
                     die eine Stelle für Rechte; Wurzel und Geräteordner ohne
                     Stufen, 409 als Satz unter der Liste), dazu Größe mit
                     Grenze, Papierkorb, letzte Änderungen
                     (`AenderungenDialog.tsx`) und Wegwerfen (Kennung
                     abtippen). Der Abgleich steht zugeklappt darunter, mit
                     „Jetzt nachholen" nur bei Offenem. Die Anleitung zum
                     Verbinden eines Rechners steht nicht hier, sondern in den
                     Einstellungen (`einstellungen/RechnerVerbinden.tsx`, unter
                     „Angemeldete Rechner", ein Befehl zum Kopieren; auch der
                     Administrator findet sie dort, damit sie nur einmal steht).
                     `firmenordner/useFirmenordner.ts`.
    modelle/       Die Modelle des Geräts: `ModelleAnsicht.tsx` (der Bereich
                   „Modelle" der Verwaltung: Zeile Speicher für KI, je Modell
                   eine Zeile), `ModellZeile.tsx` (Größe, Fähigkeiten, warm,
                   nutzende Flows, Sperre beim Entfernen),
                   `ModellHinzufuegen.tsx` (geprüfte Liste und Ollama-Name,
                   mit Prüfung vorab), `useModelle.ts` (Abfragen/Mutationen),
                   `DownloadProgress.tsx`. Keine Knöpfe zum Laden oder
                   Entladen: das Gerät regelt das nach Nutzung.
    system/        Anmeldung, Systemzustand und Betrieb, darunter
                   `sicherung/` (Sicherung auslösen, Liste,
                   Wiederherstellungstest, Kopie außerhalb) und
                   `geraetezustand.ts` (speist die Auslastung).
    apps/          Die eigenen Apps: `meineApps.ts` (Hook + `zuEintraegen`,
                   eine App mit Live- und Teststand ergibt zwei Einträge),
                   `Uebersicht.tsx` (die Startseite; „Für Sie" und die
                   Admin-Hinweise kommen als **Slot** herein, siehe unten) und `AppRahmen.tsx` (App
                   im iframe auf `/apps/<id>/`). **Kein `sandbox` am
                   iframe** — es nähme ihm die eigene Herkunft und damit das
                   Sitzungscookie, an dem die Forward-Auth hängt; den Rahmen
                   setzt die CSP (`frame-src 'self'`). Dieselbe Herkunft
                   trägt das **Theme** in die App: `AppRahmen` schreibt
                   `data-theme` in das Dokument (bei jedem `load` und jedem
                   Wechsel) und schickt `postMessage {typ:'arasul:theme',
                   theme}`. Das Theme steht **weder im `key` noch in der
                   Adresse** — beides tauschte das iframe-Element aus, und
                   die App finge von vorn an. Über dem iframe schwebt oben
                   rechts das Icon der **Rückmeldung** (`rueckmeldung/`, J42,
                   M7): Foto des Dokuments im Rahmen mit `modern-screenshot`
                   (`bildschirmfoto.ts`, Bibliothek erst beim ersten Foto
                   nachgeladen), Stelle markieren (`Markierung.tsx`), Formular
                   (`RueckmeldungKnopf.tsx`), `POST /api/rueckmeldungen`. Keine
                   App bekommt dafür Code. Vertrag `docs/features/RUECKMELDUNG.md`.
    freigaben/     „Für Sie" auf der Startseite, seit M5 (04.10.2026) für
                   jeden: nur die Freigaben, die bei mir liegen (bei mir
                   persönlich oder, ohne Standardperson der Stufe, bei allen
                   mit Zugang; das Backend filtert). Je Freigabe eine Zeile:
                   Gegenstand, App, seit wann; ein Klick öffnet eine App, die im
                   Manifest `zeigt_freigaben` erklärt, beim Vorgang
                   (`oeffne({type:'app', vorgang})`, Adresse
                   `?freigabe=<nummer>`); jede andere (Rückfall, Kontrakt 12,
                   `APP-PAKET.md`) öffnet die Freigabe hier mit dem Baustein
                   `Freigabe` und kehrt danach zur Liste zurück. Darunter bei wem
                   sie liegt und „Weitergeben an …" (nur an den Kreis), beim
                   Admin ohne Standardperson ein Hinweis auf die Verwaltung;
                   zugeklappt, was bei anderen liegt, mit „Übernehmen".
                   `OffeneFreigaben.tsx`, `frist.ts`. Abfragen und Mutationen
                   in `hooks/useOffeneFreigaben.ts` — nach jedem Ausgang wird
                   die Liste entwertet, auch nach Fehler: ein 409 heißt gerade,
                   dass die Liste veraltet ist. Die Zahl am Haus zählt nur „bei
                   mir". Leer steht dort eine Zeile („Keine Freigabe liegt bei
                   Ihnen.").
    entwickler/    Die Schauseite der Bibliothek: `/entwickler/bausteine`,
                   jedes Primitiv **und jedes Muster** aus `@marken` in
                   allen Zuständen, hell und dunkel. Drei Dateien:
                   `Schauseite.tsx`, `SchaustueckeH4.tsx`,
                   `SchaustueckeMuster.tsx`. In **keinem** Menü — sie ist für
                   den, der eine App baut. Gemessen von
                   `scripts/test/schauseite.mjs`.
    workspace/     Die Shell (Karte glas-rahmen-und-leiste, 20.11.2026): auf
                   dem Verlauf `--verlauf-rahmen` links die Aktivitätsleiste
                   aus Glas, daneben genau eine Ansicht als deckende Fläche
                   (Radius 18 px seit J53, 8 px Abstand). Es gibt keine Kopfleiste,
                   keine Tab-Leiste, keine rechte Spalte, keine zweite
                   Seitenleiste und keine Statuszeile mehr (kein Datum,
                   keine Uhrzeit; eine Störung ist eine Meldung). **Immer aktiv** — `/`
                   landet nach Login auf `/workspace`, ohne weiteren Pfad auf
                   der **Startseite**.
                   • **ActivityBar** — Glas (`.glas.glas-grund`), 52 px
                     breit, Radius 18 px, drei Abschnitte mit zwei Trennern
                     (`leiste-trenner`). Oben das Haus (Startseite, mit der
                     Zahl offener Freigaben aus `useOffeneFreigaben`),
                     darunter die eigenen Apps, jede genau einmal
                     (`zuLeiste`, `ordneLeiste`; ein Klick öffnet die
                     Fassung aus `zuletztStand` im Store, `standFuerKlick`),
                     als Symbol (`symbol` aus
                     `app.json`: Lucide-Name, über `symbolsatzLaden` aus
                     `@marken/symbole` nachgeladen in
                     `components/AppSymbol.tsx`, oder Kürzel; ohne Symbol ein
                     neutrales Fenster-Symbol, keine Buchstaben) mit dem
                     Namen im Tooltip (`GET /api/apps/meine`, ab etwa zehn
                     rollt der Teil). Jeder ordnet sie durch Ziehen oder mit
                     Alt+Pfeil hoch/runter; die Reihenfolge liegt am Gerät
                     (`GET/PUT /api/apps/reihenfolge`, `useAppReihenfolge`),
                     nicht im Browser, unten fest Terminal [Entwickler],
                     Verwaltung [admin], Zahnrad [alle] und das Konto (rund,
                     Menü mit Name, Rolle und „Abmelden“). Auswahl ist
                     eine getönte Fläche (`bg-primary/14`), kein Balken;
                     Hover blendet in 120 ms ein, `motion-reduce` gilt. Ganz
                     oben das Logo des Hauses, falls hinterlegt (Verwaltung,
                     Gerät, Unternehmen; `GET /api/darstellung/logo?stand=…`,
                     der Stand kommt aus `useGeraetMarke`).
                   • **Startseite** — oben der `Kopf` wie auf jeder Seite (Gruß
                     mit Vorname, sonst Anzeigename, als Titel, der Stand der
                     Freigaben als Satz, bei offenen der Knopf „N Freigaben
                     warten auf Sie" zur Liste; seit J50 ohne Band), „Für
                     Sie", eine Kachel je App mit Symbol auf getöntem
                     Quadrat, Name und Zeile offener Freigaben aller
                     Fassungen; ein Klick öffnet die zuletzt benutzte
                     (`standFuerKlick`) (`features/apps/Uebersicht.tsx`); beim
                     Admin zuletzt `AdminHinweise` (`useAdminHinweise.ts`:
                     Sicherung fehlgeschlagen/älter als ein Tag, Update bereit,
                     App gestört, Fassung wartet auf Live, Lizenz knapp; mit
                     den Schlüsseln der Verwaltung, leer ist leer — keine
                     grünen Meldungen). Die Shell reicht beides als Slot.
                   • **AnsichtInhalt** — die Weiche (`AnsichtWeiche`) und
                     die ErrorBoundary; der Schlüssel ist `ansichtId`,
                     ein Wechsel baut neu auf, ein Bereich der Verwaltung
                     nicht. Die Apps stehen im `AppStapel`: die offene und
                     die letzten drei Apps, die man verlassen hat, bleiben
                     als `invisible inert` gemountet (Eingaben und
                     Scrollstand bleiben), die vierte fällt heraus.
                   • **Ansichten** — `dashboard`, `app`, `settings`
                     [persönlich, alle, mit `bereich`], `verwaltung` [admin,
                     mit `bereich` und `abschnitt`], `terminal` [nur Rolle
                     Entwickler, `nurFuerEntwickler`; `features/terminal/`,
                     ttyd im iframe auf `/terminal/`, bleibt wie eine App im
                     Hintergrund am Leben] (`stores/workspaceStore.ts`). Eine App
                     trägt `appId` und `stand`. **Nichts wird gespeichert**:
                     die Ansicht steht vollständig in der Adresse, die Shell
                     spiegelt beide ineinander. `/workspace/modelle` und
                     `/workspace/store` landen im Bereich Modelle.
                   • **Die Rolle blendet aus, das Backend entscheidet.**
                     `nurFuerAdmin()` (Store) ist die eine Liste dafür,
                     gelesen von der Shell (Adresse) und der Ansicht (der
                     Satz statt der Seite). `requireRole` im Backend
                     antwortet ohnehin mit 403.
                   • **Kapsel** (`features/apps/Kapsel.tsx`, gesetzt von
                     `AppRahmen`) — Glas oben rechts über jeder App, 32 px:
                     Umschalter Live und Test (nur wenn `/apps/meine` beide
                     nennt; die eine Stelle dafür, NAVIGATION_AUSNAHMEN) und
                     das Rückmelde-Icon; der App nennt `AppRahmen` den Platz
                     als `--ara-kapsel-platz`. Die Testfassung trägt (in
                     `WorkspaceShell`) 2 px Blau um die Fläche und das Wort
                     Test oben innen.
                   • **Suche, Gruppe „Inhalte“** (`Suche.tsx`, `inhaltsSuche.ts`, J58) —
                     Datensätze der Apps: das Frontend fragt jede App mit
                     `suche: true` in `/api/apps/meine` selbst (`GET
                     /apps/<id>/api/suche`, entprellt, 800 ms Abbruch je App,
                     Teststand nur der offenen App), die Werkstatt über
                     `/api/werkstatt/suche`. Ein Klick öffnet die App mit
                     `Ansicht.ziel` (Pfad relativ zur App, `?ziel=` in der
                     Adresse, `zielSaeubern` hält ihn in der App).
                   • **Befehlspalette** (`Befehlspalette.tsx`, J51) — ⌘K/
                     Strg+K (`istPalettenTaste` im Store, auch aus dem iframe
                     über `AppRahmen`), am Handy „Mehr“ › „Springen zu …“;
                     `paletteOffen` im Store. Springt zu Apps (Testfassung
                     als eigener Eintrag), Verwaltung [admin], Einstellungen
                     (`einstellungen/bereiche.tsx`). Glas über `CommandDialog`.
                   • **Unter 900 px** (Klickentwurf 8, J60, 30.11.2026)
                     gibt es kein Dock und keine Leiste unten. In der
                     Glasleiste links auf Start und Store das Menü
                     (`MenueBlatt.tsx`, Blatt von unten: Seiten mit Start,
                     Für Sie samt Zahl, Store, Zuletzt, „Rückmeldung
                     geben“, Einstellungen, Verwaltung [admin], Terminal
                     [Entwickler]; darunter alle Apps mit Abteilung oder
                     „Test“), auf Unterseiten der Zurück-Pfeil; rechts nach
                     Rückmeldung und Suche das blaue Plus „Neu aus jeder
                     App“ (`NeuAuswahl`). Live und Test sind dort ein Icon
                     (`Kapsel.tsx`). Die Startseite zeigt am Handy keinen
                     Knopf „Freigaben warten“. Eine App trägt ihren Titel
                     selbst; die Leiste nennt ihn nicht noch einmal.
                   • **Rückmeldung zur Schale** — auf jeder Ansicht ohne
                     App steht das Rückmelde-Icon in der Glasleiste
                     (`SchalenKopf`, `RueckmeldungKnopf` mit `flaeche`), mit
                     der reservierten Kennung `arasul` und der Seite unter
                     `/workspace` (`docs/features/RUECKMELDUNG.md`).
                   • **Flächenfarbe** — die Ansicht ist deckend
                     (`bg-background`), Verwaltung und Einstellungen stehen
                     darin durchsichtig; `--card` bleibt erhabenen Elementen
                     vorbehalten, Glas schwebenden Bedienflächen (DESIGN.md).
  components/
    ui/            Nur noch, was über dieses Gerät Bescheid weiß. Eine neue
                   Seite baut auf `@marken` auf, statt die Klassenkette neu
                   zu schreiben (Festlegungen: `docs/development/DESIGN.md`).
                   Übrig sind vier, und jede weiß etwas über dieses Gerät:
                   `AuthCard` (Maskottchen, Produktname), `Skeleton.tsx`
                   (Form einer Zeile hier), `NichtGefunden` (Adresse des
                   Arbeitsbereichs), `ErrorBoundary`. Der Ordner ist nicht
                   von `bausteine.py` ausgenommen: ein `h1`, eine Tab-Leiste
                   oder ein handgebauter Dialog ist überall unter `src/` ein
                   Befund.
    Bereichsrahmen.tsx  Verwaltung und Einstellungen um das Muster
                   `Seitenleiste` (Titel, Gruppen, Blatt unter 900 px): beide
                   Features brauchen ihn, deshalb steht er hier und nicht in
                   einem Feature-Ordner. `PersonAvatar.tsx` ebenso.
    mascot/        Das Maskottchen.
  hooks/           Cross-feature hooks (useApi, useTheme, …).
                   `useSchmalesFenster` steht nicht hier, sondern in
                   `@marken` — es gibt genau eine Schwelle (900 px) im
                   Produkt, und die Bibliothek braucht sie selbst. `useTheme`
                   liest das Theme des Angemeldeten aus dem `AuthContext`
                   (`admin_users.theme`) und schreibt es über
                   `PUT /api/darstellung` — nicht in den `localStorage`.
  contexts/        Global state (Auth, Toast, Download, Activation).
  stores/          zustand stores (workspaceStore: die eine offene Ansicht).
  lib/             queryClient. `cn()` steht in `@marken` — ein Primitiv
                   dort darf nicht aus der Shell importieren.
  utils/           Pure utilities (csrf, formatting, token, lazyNachladen —
                   `React.lazy` mit zweitem und drittem Versuch: ein
                   verlorenes `import()` strandete den Menschen sonst auf
                   einer Fehlerseite, obwohl an seinem Gerät nichts ist;
                   `lazyMitVorladen` dazu mit `vorladen()` für den Leerlauf —
                   React 19 enthüllt eine frisch suspendierende Ansicht erst
                   nach rund 300 ms, die Shell lädt Einstellungen, Verwaltung
                   und Modelle deshalb vor).
  config/          api.ts (API_BASE, getAuthHeaders).
  types/           Cross-feature TypeScript types.
  index.css        Import der Tokens aus `@marken/theme.css` plus die
                   Shell-eigenen Regeln (Aliasse, Alpha-Skalen, Komponenten-CSS).
  App.tsx          Router, providers, lazy-loaded route shells. Was vor der
                   Shell stehen kann, ist abschließend: `CreateAdmin` (das
                   Gerät hat noch keinen Administrator) und
                   `PasswortWechseln` (ein Startpasswort). Der
                   Einrichtungsassistent ist gestrichen — Begründung in
                   Migration 179.
```
