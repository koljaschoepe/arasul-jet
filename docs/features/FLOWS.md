# Flows

> Diese Seite beschreibt, was die Flow-Engine tut. Bedient wird sie über die
> API; eine Oberfläche dafür gibt es seit dem Umbau vom 26.08.2026 nicht. Wie
> Läufe im Zielbild gelesen werden, legt Phase D4 des Überordner-Plans fest.

Ein **Flow** ist eine vorkonfigurierte Aufgabe, die das lokale Modell mit
Werkzeugen ausführt. Technisch ist ein Flow eine Markdown-Datei mit
YAML-Kopf. Seit Phase C6 gibt es davon **zwei Herkünfte**, und der Rest dieser
Seite gilt für beide:

| Herkunft                 | Wo die Datei liegt                           | Wem sie gehört                               |
| ------------------------ | -------------------------------------------- | -------------------------------------------- |
| **Plattform** (Plan 011) | `data/flows/` (im Container `/arasul/flows`) | dem Betreiber; gelesen über `GET /api/flows` |
| **App** (Phase C6)       | im App-Paket unter `flows/*.md`              | dem Partner, der die App gebaut hat          |

Für die Flows der Plattform ist die **Datei** die Wahrheit. `GET /api/flows`
listet sie (das Ara-Kit liest die Liste vor und nach einem Update); eine
fehlerhafte Datei steht dort getrennt unter `fehlerhaft`. Anlegen, Ändern und
Löschen über die Schnittstelle gibt es seit dem 06.10.2026 nicht mehr: die
Datei wird auf dem Gerät abgelegt.

Für die Flows einer App ist die **registrierte Zeile** die Wahrheit
(`app_flows`, je App und Stand beim Einspielen angelegt) — sonst änderte sich
der Flow eines laufenden Livestandes, sobald jemand unter dem Versionsordner
etwas editiert. Sie stehen nicht in `GET /api/flows`;
was ein Administrator daran ändern darf, ist das **Modell** — eines vom Gerät
oder, seit Phase D4, eines bei einem Anbieter draußen —, und das steht in
`flow_settings`. Alles Weitere dazu:
[`APPS.md`](APPS.md#die-flows-einer-app-phase-c6) und
[`APP-PAKET.md`](APP-PAKET.md).

## Aufbau einer Flow-Datei

```yaml
---
name: zusammenfassung
beschreibung: Liest die Dateien im Arbeitsordner und fasst sie zu einem Thema zusammen.
modell: gemma4:26b-q4 # optional, sonst das Standardmodell
argumente:
  - name: thema
    typ: freitext # freitext | auswahl
    beschreibung: Das Thema, unter dem zusammengefasst wird
    pflicht: true
ordner: [/arasul/flows/arbeit/demo] # absolute Pfade im Backend-Container; der ERSTE ist das Arbeitsverzeichnis
werkzeuge: [dateien_lesen, dateien_suchen, subagent]
rollen:
  - name: leser
    werkzeuge: [dateien_lesen] # nie mehr als der Flow selbst darf
    ergebnis: { felder: [fakten], max_zeichen: 2000 }
    prompt: Lies die Datei und gib nur die belegten Fakten zurück.
grenzen:
  max_aufrufe: 20 # Subagent-Aufrufe über ALLE Ebenen
  zeitlimit_s: 900
  werkzeug_runden: 10
  max_tiefe: 2 # wie tief Rollen sich verschachteln dürfen (1 bis 5)
---
Recherchiere gründlich zum Thema {{thema}}.
```

Der Markdown-Rumpf ist der Prompt; `{{argument}}`-Platzhalter werden durch die
Werte ersetzt. Jeder Platzhalter braucht ein passendes `argumente`-Feld, sonst
wird die Datei abgewiesen. Flow- und Argumentnamen sind eng gefasst:
Kleinbuchstaben, Ziffern, Bindestrich (der Flow-Name ist zugleich der
Dateiname).

### Argument-Typen

| Typ        | Wirkung                                          |
| ---------- | ------------------------------------------------ |
| `freitext` | Der Wert wird als Text in den Prompt eingesetzt. |
| `auswahl`  | Nur einer der Werte aus `optionen` ist gültig.   |

`standard` belegt ein Argument vor und schließt `pflicht: true` aus.

### Werkzeuge

`dateien_lesen`, `dateien_schreiben`, `dateien_bearbeiten`,
`dateien_anhaengen`, `dateien_suchen`, `symbol_suche`, `subagent`,
`freigabe_anfordern`, `route_aufrufen`. Ein Flow bekommt **genau** die
deklarierten Werkzeuge; ein unbekannter Name ist ein Schreibfehler und wird
abgewiesen.

- Die Datei-Werkzeuge und `symbol_suche` verlangen mindestens einen erlaubten
  `ordner`; der erste ist das Arbeitsverzeichnis, relative Pfade lösen sich
  dagegen auf. Jeder Zugriff ist symlink-geprüft und auf die erlaubten Ordner
  beschränkt, `../` und Ausbrüche werden abgewiesen.
- `dateien_suchen` findet Dateien nach Namensmuster (Glob, z. B. `*.md`,
  `**/*.js`) und/oder nach Textinhalt (`text` = Teilzeichenkette, Groß-/
  Kleinschreibung egal, mit Zeilennummer; kein Regulärer Ausdruck, das schützt
  vor ReDoS). Treffer, Dateizahl und gelesene Bytes je Datei sind gedeckelt.
- `dateien_bearbeiten` ersetzt genau einen Textblock (Suchen/Ersetzen,
  `alle: true` für alle Vorkommen); `dateien_anhaengen` hängt einen Abschnitt
  ans Ende einer Datei (legt sie an, Deckel 16 MB). Damit entstehen lange
  Dokumente abschnittsweise statt in einem riesigen Schreibvorgang.
- `symbol_suche` findet Definitionen und Verwendungen in Quelltext innerhalb
  der erlaubten Ordner.
- `subagent` verlangt `rollen` und umgekehrt: eine Rolle darf nie mehr
  Werkzeuge haben als der Flow selbst.
- `freigabe_anfordern` hält den Lauf an, bis ein Mensch entscheidet (unten).
- `route_aufrufen` ruft eine Route der eigenen App oder einer anderen, aber
  nur eine, die der Kopf unter `routen` nennt, und nur mit dem Zugang des
  Menschen des Laufs zur Ziel-App
  ([Routen von Apps](#routen-von-apps-als-werkzeug-m5-04102026-kontrakt-13)).
  Es gibt keine Shell und kein Werkzeug, das eine freie Adresse ruft.

### Subagenten und Kontext-Sparsamkeit

Eine Rolle liefert ihr Ergebnis **ausschließlich** in den unter `ergebnis.felder`
deklarierten Feldern, hart auf `max_zeichen` gekappt. Die Rohdaten (ganze
Dateitexte) stehen nur im Lauf-Protokoll, erreichen aber nie den
Orchestrator-Kontext. Das ist der Hebel, mit dem ein kleines lokales Modell wie
ein großes wirkt: gezielt wenig Kontext statt „alles ins Modell".

Im Lauf-Protokoll ist jeder Subagent ein **echter Baum** (Migration 124): sein
Schritt entsteht schon **vor** der Ausführung, und die inneren Werkzeug-Aufrufe
der Rolle werden Kind-Schritte (`flow_run_steps.parent_step_id`); `modell` hält
fest, welches Modell den Schritt getrieben hat. Rohdaten der Schritte liefert
`GET /api/laeufe/:id?raw=1`.

### Der Gedankengang (Phase D4)

Ruft das Modell ein Werkzeug auf, sagt es fast immer auch, **warum** („Ich hole
zuerst den Bericht der Woche, dann …"). Bis D4 fiel dieser Text weg: die
Werkzeug-Schleife meldete nur die letzte Runde, die ohne Werkzeug-Aufruf. Im
Protokoll stand damit eine Kette von Handgriffen ohne einen Satz dazu, und die
Frage „warum hat der Flow das getan" ließ sich nicht beantworten.

Seit D4 wird er als Schritt der Art `modell` mitgeschrieben (die Spalte kennt
Migration 112 seit jeher), getrennt von der **Antwort** des Laufs: der
Gedankengang ist sein Weg dorthin. Gelesen wird er im Bereich Läufe der
Verwaltung (Verwaltung → Läufe).

Er entsteht nur, wo das Modell überhaupt frei entscheidet. Ein Flow mit einer
festen `schritte`-Kette hat keinen; dort steht die Reihenfolge in der Datei.

### Jeder Modellschritt im Protokoll der Modellaufrufe (J35, 26.09.2026)

Der Lauf zeigt, **was** ein Flow getan hat. Nachweisen muss eine Kanzlei aber
jeden Vorschlag eines Modells an **einer** Stelle, auch den Satz, den ein Flow
nach einer Freigabe schreibt — und das ist `ki_aufrufe`, wo seit Migration 187
schon jede Auslesung steht. Seit Migration 189 geht jede Runde der
Werkzeug-Schleife (Orchestrator, Rolle, Prüfschritt, Synthese) über
`kiProtokoll.flowSchritt` (`toolLoop.modellFragen`): eine Zeile mit App,
Stand, dem **Einreicher** aus dem Start des Laufs, Modell (extern als
`anbieter/modell`), Dauer, Ausgang, `lauf_id` und dem sha256 dessen, was das
Modell sagte (mit einem Werkzeugaufruf: Text und Aufrufe zusammen). `endpunkt`
ist `flows/<name>`. Ein Flow der Plattform steht mit dem Menschen da, dem der
Lauf gehört. Scheitert die Zeile, läuft der Flow weiter — anders als bei den
Wegen der Schnittstelle, wo ohne Zeile kein Aufruf stattfindet: ein halber
Lauf wäre der größere Schaden. Gelesen wird es unter Einstellungen → Apps →
Modellaufrufe, mit „Lauf N".

**`runden` je Rolle.** Eine Rolle erbt ohne eigene Angabe die
`werkzeug_runden` des Flows, und zwar bei **jeder** Delegation. Mit
`runden: <1..20>` bekommt sie ein eigenes, kleineres Budget; größer als das
des Flows wird es nie. Am 22.08.2026 auf dem Orin gemessen: eine Such-Rolle
erbte zwölf Runden und rief ihr Suchwerkzeug 26-mal auf, obwohl ihr Prompt
drei bis fünf Treffer verlangte. Eine Rolle, die genau eine Suche machen
soll, bekommt `runden: 1`.

### Schritt-Kette (deterministische Orchestrierung)

Standardmäßig ist ein Flow **modellgetrieben**: der Rumpf-Prompt sagt dem
Orchestrator-Modell, wann es an welche Rolle delegiert. Wer die Reihenfolge
**fest** vorgeben will, deklariert eine optionale `schritte`-Liste:

```yaml
schritte:
  - name: suchen # eindeutiger Schrittname (dient zugleich als {{platzhalter}})
    typ: subagent # an eine deklarierte Rolle delegieren
    rolle: sucher
    auftrag: Finde die Dateien zum Thema {{thema}}.
  - name: lesen
    typ: subagent
    rolle: leser
    auftrag: |
      Lies die genannten Dateien und gib die Fakten samt Fundstelle zurück:
      {{suchen}} # die Ausgabe des Schritts „suchen"
    iterationen: 1 # Schritt bis zu N-mal wiederholen (Standard 1)
  - name: aufraeumen
    typ: werkzeug # EIN Werkzeug direkt aufrufen (kein Modell)
    werkzeug: dateien_suchen
    parameter: { muster: '*.tmp' }
```

Der Executor führt die Schritte in **fester Reihenfolge** aus und reicht die
Ausgabe jedes Schritts als `{{schrittname}}` in die nächsten weiter; innerhalb
einer Wiederholung steht die vorige Ausgabe als `{{vorher}}`. Danach
synthetisiert der Rumpf-Prompt die Antwort aus den gesammelten
Schritt-Ausgaben. Ein `subagent`-Schritt braucht das Werkzeug `subagent` und
eine passende Rolle; ein `werkzeug`-Schritt darf nur ein vom Flow freigegebenes
Werkzeug nutzen. Ein Schritt kann mit `wiederhole_ueber: <name>` über eine
Liste laufen (JSON-Array oder eine Zeile je Element, höchstens 50), mit
`{{element}}`, `{{index}}`, `{{anzahl}}` im Auftrag; `modell` je Schritt
überstimmt das Flow-Modell.

### Modell und Fähigkeiten je Schritt (M5, 04.10.2026)

Der Entwickler nennt je `subagent`-Schritt das Modell, das er meint (`modell`
am Schritt, sonst `modell` an der Rolle), und was der Schritt braucht
(`faehigkeiten`: `text`, `bild`, `werkzeuge`, `mindestkontext`, Kontrakt 8).
Auf der App-Seite der Verwaltung steht je Schritt das **Original** (was der
Entwickler nennt) neben dem Modell, **mit dem der Schritt läuft**.

- **Wahl.** Der Admin stellt einen Schritt nur auf ein Modell um, das am Gerät
  liegt und **alle** Fähigkeiten des Schritts erfüllt. Andere bietet die
  Auswahl nicht an, und das Backend weist sie mit `400` ab. Prompts ändert er
  nicht; Laden und Entladen regelt das Gerät selbst nach Nutzung.
- **Woher die Fähigkeiten der Modelle kommen.** Aus dem Modellkatalog
  (`llm_model_catalog`): `text` aus Aufgabe und Typ (ein Einbettungs- und ein
  reines Bildmodell führen keinen Schritt mit Auftrag), `bild` aus
  `supports_vision_input`, `kontext` aus `context_window` (vom Gerät aus
  `/api/show` gelesen), `werkzeuge` aus `supports_tools` (Migration 205; Ollama
  meldet `tools` unter `capabilities`, der Steckbrief liest es nach). Was der
  Katalog nicht weiß, schließt aus: ein unbekannter Kontext erfüllt keinen
  Mindestkontext.
- **Die Wahl überlebt ein Update.** Sie liegt in `flow_schritt_modelle`, ohne
  Stand, nicht in der Flow-Datei und nicht in `app_flows`.
- **Fehlt das genannte Modell am Gerät,** läuft der Schritt mit dem
  Standardmodell. Der Lauf vermerkt es (ein Schritt der Art `hinweis` mit dem
  Namen `modell`, vor dem Schritt), die App-Seite zeigt den Hinweis am Schritt,
  die Startseite des Admins unter „Braucht Ihre Aufmerksamkeit". Dasselbe gilt,
  wenn eine Wahl nicht mehr passt (Modell entfernt, Fähigkeit neu gefordert):
  dann gilt das Original, sonst der Standard.
- **Ein Modell aus dem Plan sticht `rolle.modell`:** der Admin hat den Schritt
  umgestellt, nicht die Rolle. Ein Flow mit **externem Modell** (D4) ist
  ausgenommen, er rechnet ganz draußen.
- **Nennt der Entwickler kein Modell,** folgt der Schritt dem Modell des Flows;
  der Admin kann ihn trotzdem umstellen.

Wege: `GET /api/apps/:id/schritt-modelle`, `PUT
/api/apps/:id/flows/:name/schritte/:schritt/modell`, `GET
/api/apps/modell-hinweise` ([API_REFERENCE.md](../api/API_REFERENCE.md)).
Abnahme: `scripts/test/modell-je-schritt-abnahme.sh` (Probe-App `tests/probe-modell`, ohne Modellantwort: der Lauf hält an einer Freigabe). Am Orin am 04.10.2026 dreimal hintereinander 58 grün, 0 rot.

### Ohne lokale KI, und wenn eine Rolle scheitert (J67)

Auf einem Gerät ohne lokale KI rechnet ein Flow mit dem KI-Zugang des Geräts
([API_REFERENCE.md](../api/API_REFERENCE.md), „KI-Zugang des Geräts"), auch jede
Rolle, die im Paket ein eigenes `modell` nennt: dieses Modell gibt es dort nicht.
Schritte mit Bild nehmen das Modell für Bilder. Eine Einstellung am Flow (D4) gilt
vor dem Zugang. Eingetragen wird er unter **Verwaltung → KI-Zugang** (J68); „Modell
je Schritt" steht auf so einem Gerät nicht an der App, es gibt nichts zu wählen. **Mit lokaler KI geht nichts von selbst nach draußen,** auch nicht,
wenn sie ausfällt; der Lauf scheitert dann mit einem Satz.

**Ein Flow ohne KI-Schritt braucht keine KI und fragt keinen Anbieter (J73, J77).**
Eine Regel entscheidet vor dem ersten Schritt (`apps/dashboard-backend/src/services/flows/modellbedarf.js`):

- **Ohne KI-Schritt** ist ein Flow, der `schritte` nennt, alle `typ: werkzeug`, und
  kein Ausgabedokument verlangt. Freigaben und `ergebnis_bestaetigen` zählen nicht
  als KI.
- **Mit KI** ist jeder andere: keine `schritte`, ein Schritt `typ: subagent` oder ein
  Dokument (`ausgabe.format`).

| Das Gerät                                   | Flow ohne KI-Schritt                                                                      | Flow mit KI                                                                            |
| ------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| hat weder lokale KI noch Zugang             | läuft bis zum Ende, auch über einen Neustart hinweg                                       | endet als `fehler` mit „Kein KI-Modell eingerichtet …", ohne Schritt und ohne Freigabe |
| rechnet über den KI-Zugang                  | ebenso; nichts geht an den Anbieter, und fällt er aus, merkt der Lauf es nicht            | rechnet beim Anbieter und scheitert mit ihm                                            |
| hat lokale KI                               | das Modell schreibt den Satz zum Schluss; fehlt es oder antwortet es nicht, läuft er ohne | rechnet am Gerät                                                                       |
| hat am Flow einen Anbieter eingestellt (D4) | wie beim KI-Zugang, auch mit lokaler KI                                                   | rechnet bei diesem Anbieter                                                            |

Wo niemand den Text aus dem Rumpf schreibt, ist das Ergebnis die Ausgabe des
Schritts, bei mehreren je Schritt ein Absatz `<name>: <Ausgabe>`; ein `hinweis` mit
dem Namen `ohne_ki` sagt es am Lauf und in `hinweise`. Ein Lauf, der nur noch auf die
Bestätigung seines Ergebnisses wartete, braucht zum Fortsetzen kein Modell.

**Ein wartender Lauf bleibt bei der KI, mit der er begann (J79).** Beim Start hält
der Lauf fest, wo er rechnet (`flow_runs.ki_weg`). Trägt ein Administrator einen
Anbieter ein, während der Lauf auf eine Freigabe wartet, am Gerät oder am Flow, gilt
das für neue Läufe (`modellWeg.waehleWeiter`):

| Der Lauf begann                             | Nach der Freigabe                                                                      |
| ------------------------------------------- | -------------------------------------------------------------------------------------- |
| am Gerät, und die lokale KI ist da          | rechnet am Gerät weiter, mit seinem Modell                                             |
| am Gerät, und die lokale KI ist weg         | hält an: `fehler` mit „… geht er nicht von selbst. Bitte neu einreichen.“, kein Aufruf |
| bei einem Anbieter, und der ist noch da     | rechnet dort weiter; erkannt wird er an Protokoll, Name und Port seiner Adresse        |
| bei einem Anbieter, jetzt steht ein anderer | rechnet am Gerät, wenn es lokale KI hat, sonst hält er an                              |
| vor 0.16.1, ohne Beleg für einen Anbieter   | wie am Gerät begonnen                                                                  |

Ein Lauf ohne KI-Schritt und einer, der nur noch auf die Bestätigung seines
Ergebnisses wartet, sind davon nicht berührt. Die App reicht den Vorgang neu ein; der
neue Lauf rechnet dort, wo das Gerät jetzt rechnet.

**Für das Kit:** `ki.stand.flows_ohne_ki` im Kontrakt (und `ki.flows_ohne_ki` in
`GET /api/v1/external/models`) ist `true`. Fehlt das Feld, ist das Gerät älter als
0.12.2 und bricht bei `betriebsart: ohne` jeden Lauf ab; nur dann holt eine App den
Vorgang gleich zurück in Arbeit. Sonst wartet er auf seine Freigabe wie mit KI.
Dieselbe Regel steht im Kontrakt unter `ki.regeln`.

Scheitert eine Rolle, kann der Lauf trotzdem zu Ende kommen. Er sagt es dann: ein
Schritt der Art `hinweis` mit dem Namen `rolle_gescheitert`, einmal je Rolle, und
derselbe Satz in `hinweise` von `GET /api/v1/external/flows/runs/:id`.

### Grenzen (Notbremsen)

`max_aufrufe` (Subagent-Aufrufe über alle Ebenen), `zeitlimit_s`,
`werkzeug_runden` und `max_tiefe` bremsen einen Lauf. `max_tiefe` (1 bis 5,
Standard 2) bestimmt, wie tief sich Subagent-Rollen gegenseitig aufrufen
dürfen (Orchestrator = Ebene 0); die GPU arbeitet sequenziell, jede Ebene
kostet Laufzeit. Wird eine Grenze erreicht, endet der Lauf sauber und nennt
Grund und bisheriges Ergebnis.

## Läufe

Ein Lauf startet über einen Auslöser (unten: HTTP mit Schlüssel, Zeitplan,
Ereignis der App) und läuft serverseitig weiter, egal ob ein Client zusieht.
`GET /api/laeufe/:id` liefert Lauf und Schritte, `POST /api/laeufe/:id/abbrechen`
stoppt ihn wirklich. Läufe liegen in `flow_runs` und `flow_run_steps` und
tragen Status `laeuft | fertig | fehler | abgebrochen`. Die früheren Wege unter
`/api/flows/laeufe` (Start, SSE-Strom, Abbrechen, Wiederholen) sind am
06.10.2026 gefallen. Ein Neustart des Backends setzt jeden noch **laufenden**
Lauf auf `fehler`; ein Lauf, der auf eine Freigabe **wartet**, bleibt stehen
(Abschnitt Freigaben).

Seit Phase C6 trägt ein Lauf zusätzlich `app_id` und `stand` — beide `NULL`
bei einem Flow der Plattform. Sie sind **kein** Fremdschlüssel, mit derselben
Begründung, mit der `flow_name` seit jeher keiner ist: ein Lauf ist Geschichte
und soll lesbar bleiben, wenn die App längst weg ist. Ein Schlüssel, der einer
App gehört, sieht auch nur die Läufe **dieser** App in **diesem** Stand.

**Läufe der Verwaltung (M5).** Der Bereich Läufe der Verwaltung ist die eine
Stelle für Läufe: `GET /api/laeufe` über alle Apps, gefiltert nach App,
Ergebnis, Person (auch „ohne Person": Zeitplan, Ereignis) und Zeitraum, Fehler
und „nicht übergeben" oben. Jede Zeile klappt auf (mehrere zugleich, bis zu Ein-
und Ausgabe jedes Schritts, mit Freigaben, Vorschlag und Änderung), und jeder
Lauf hat eine Adresse, `/workspace/verwaltung/laeufe/<nr>`; die Filter stehen
als Abfrage in der Adresse. Der Administrator sieht und bricht **jeden** Lauf
ab, auch einen aus Zeitplan oder Ereignis, dessen `user_id` nur der technische
Besitzer ist. Die Seite einer App verweist mit der App als Filter hierher und
zeigt keine zweite Liste.

Jeder Lauf, der Dateien ändern **kann** (schreibendes Datei-Werkzeug oder
Ausgabe-Dokument), wird vorher und nachher abgezogen; der Unterschied steht
als `flow_runs.changes` am Lauf (`[{ pfad, art: neu|geaendert|geloescht,
vorher, nachher, gekuerzt, hinweis }]`). Das ist die Gegenleistung dafür, dass Flows **ohne
Bestätigungsdialoge** laufen: Du siehst hinterher, was passiert ist.

## Ausgabe-Dokumente und Stilvorlagen

`ausgabe` erklärt, was am Ende herauskommt: `format` (`keins | markdown |
pdf | docx`), `dateiname` (Muster mit `{{argument}}` und `{{datum}}`),
`vorlage` (eine Stilvorlage aus `FLOWS_DIR/vorlagen/`), `laenge` (`kurz | mittel |
ausfuehrlich` oder `wortzahl`), `sprache`, `tonalitaet`, `gliederung`. Bei
einem Dokumentformat liefert das Modell den vollständigen Inhalt als Markdown,
der Runner rendert ihn (pdfkit, `docx`) und schreibt ihn kollisionsfrei ins
Arbeitsverzeichnis (Schritt `dokument_ausgabe`). Ein Dokument-Flow braucht
deshalb einen deklarierten `ordner`.

Zwischen Entwurf und Ausgabe steht ein fester **Prüfschritt**: deterministische
Checks (Platzhalter-Reste, offene `[Stellen]`, Gliederung, Ziel-Länge), eine
Prüfrunde des Modells gegen Auftrag und Vorgaben, höchstens eine Korrekturrunde.
Getroffene Annahmen landen als `flow_runs.annahmen` am Lauf.

**Stilvorlagen** liegen in `FLOWS_DIR/vorlagen/` (im Backup enthalten). Bei
`.pdf`/`.docx` liest der Lauf den Text aus `<name>.extrahiert.txt` daneben; ein
Lauf hängt damit nie am Indexer. Eine Route zum Hochladen gibt es seit dem
06.10.2026 nicht mehr (`/api/flows/vorlagen` ist gefallen); eine Vorlage, die
schon im Ordner liegt, wird weiter gelesen. Zur Laufzeit geht
der Text (gedeckelt auf 8 000 Zeichen) als Stil- und Strukturblock in den
Prompt; eine gelöschte Vorlage wird still übersprungen.

## Auslöser: Flows von außen starten

- **HTTP direkt.** `POST /api/v1/external/flows/:name/run` (API-Key mit Scope
  `flow:run`, Body `{ args?, wait_for_result?, timeout_seconds? }`) startet
  einen Flow und gibt das Ergebnis zurück (oder `202` mit der Lauf-ID bei
  `wait_for_result: false`). So triggert ein Fremdsystem einen Flow und liest
  die Antwort.
- **Zeitpläne.** Ein Flow mit `ausloeser: zeitplan` im Kopf startet das Gerät
  selbst, zur festgelegten Zeit ([Zeitplaner](#zeitplaner-flows-nach-uhrzeit-m5-04102026)).
  Wiederkehrende Starts von außen (Cron eines Fremdsystems) gehen weiter über
  dieselbe Trigger-URL.
- **Ereignisse der App.** Ein Flow mit `ausloeser: ereignis` startet, sobald
  seine App das Ereignis meldet
  ([Ereignisse](#ereignisse-flows-auf-zuruf-der-app-m5-04102026-kontrakt-13)).
- **Eine App startet ihren eigenen Flow** (Phase C6). Sie benutzt denselben
  Endpunkt mit dem Schlüssel, den das Gerät ihr beim Einspielen in den
  Container gelegt hat. Was sie dabei sieht, entscheidet der Schlüssel: er
  trägt App und Stand, und gesucht wird mit beiden. **Nur eigene Flows** ist
  deshalb keine Prüfung in der Route, sondern die Auswahl der Quelle — eine
  App kann den Flow einer anderen nicht einmal benennen.

## Zeitplaner: Flows nach Uhrzeit (M5, 04.10.2026)

Das Gerät hat einen eigenen Zeitplaner (`apps/dashboard-backend/src/services/flows/zeitplaner.js`, Rechnung
in `zeitplan.js`). Ein Flow, dessen Kopf einen Auslöser `zeitplan` nennt,

```yaml
ausloeser:
  - typ: zeitplan
    zeitplan: '0 6 * * 1-5'
```

läuft zur festgelegten Zeit von allein. Der Ausdruck hat fünf Felder wie cron
(Minute 0–59, Stunde 0–23, Tag 1–31, Monat 1–12, Wochentag 0–7, 0 und 7 sind
Sonntag), je Feld `*`, Zahlen, Bereiche `a-b`, Listen `a,b` und Schrittweiten
`*/n`. Sind Tag **und** Wochentag eingeschränkt, genügt eines von beiden (wie in
cron). Namen (`MON`) gibt es nicht. Ein Ausdruck, den das Gerät nicht lesen
kann (Minute 61), weist es beim Einspielen der App ab.

**Die Regeln, alle am Orin gemessen** (`scripts/test/zeitplaner-abnahme.sh`):

| Frage                  | Regel                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In welcher Uhrzeit?    | In der Zeitzone des Geräts (`TZ`, Vorgabe `Europe/Berlin`), nicht in UTC. „0 6 \* \* \*" ist 06:00 Uhr deutscher Zeit, im Sommer wie im Winter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Sommer- und Winterzeit | Eine Uhrzeit, die beim Vorstellen der Uhr ausfällt (02:30 am 29.03.2026), läuft **einmal**, in der ersten Minute danach. Eine, die beim Zurückstellen zweimal vorkommt (02:30 am 25.10.2026), läuft nur beim **ersten** Mal. „Jede Minute" und „alle 30 Minuten in Stunde 2" laufen durch, wie in cron. Der nächste Termin auf der Seite der App folgt derselben Regel, auch in der zweiten Stunde.                                                                                                                                                                                                                                                                                                                           |
| Welcher Stand?         | Nur der **Livestand**. Der Teststand ist eine Fassung, die jemand ausprobiert; sein Zeitplan liefe sonst doppelt. Die Seite der App sagt es.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Genau einmal je Termin | Jeder Termin ist eine Zeile in `flow_zeitplan_termine`; wer sie anlegt (Primärschlüssel), startet den Lauf. Ein zweiter Takt oder ein Neustart des Backends im selben Termin findet sie vor und tut nichts. Stirbt das Backend zwischen Eintrag und Start, räumt der Takt der nächsten Minute auf: hat der Lauf noch begonnen, bekommt der Termin seine Nummer; sonst wird er nachgeholt, wenn er höchstens eine Stunde zurückliegt und kein Lauf des Flows offen ist, und sonst mit Grund übersprungen („Der Start … wurde unterbrochen").                                                                                                                                                                                   |
| Das Gerät war aus      | Der Zeitplaner merkt sich, bis wohin er gesehen hat (`flow_zeitplaner`). Nach einem Ausfall zählt je Flow nur der **jüngste** verpasste Termin, und der nur, wenn er höchstens **eine Stunde** zurückliegt: dann wird er **einmal nachgeholt** (`nachgeholt`). Alles andere wird **übersprungen** und steht mit Grund auf der Seite der App („Verpasst: Dienstag, 06:00 Uhr …"). Bis fünf Minuten zurück gilt ein Termin als pünktlich (`gestartet`): ein Neustart des Backends dauert so lange. Länger als sieben Tage zurück schaut er nicht. Scheitert ein Flow im Takt, bevor sein Termin eingetragen ist, rückt die Marke nicht vor, und der nächste Takt sieht noch einmal hin: kein Termin geht ohne Eintrag verloren. |
| Läuft schon ein Lauf?  | Läuft oder **wartet** (auf eine Freigabe) schon ein Lauf desselben Flows im Livestand, entfällt der Termin (`uebersprungen`, Grund „Der Lauf Nr. N dieses Flows läuft noch …"). Es startet nie ein zweiter: zwei Läufe desselben Auftrags schreiben sich in die Daten.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Pause                  | Der Admin pausiert den Zeitplan je Flow auf der Seite der App (`PUT /api/apps/:id/flows/:name/zeitplan`). Das trifft **nur den Zeitplan**: der Schalter „aktiv" ([Migration 200](../api/DATABASE_SCHEMA.md#flow_settings)) und der Start von Hand bleiben. Ein pausierter Zeitplan und ein ausgeschalteter Flow starten nichts; die Termine dazwischen verfallen ohne Eintrag und werden nach dem Fortsetzen **nicht** nachgeholt.                                                                                                                                                                                                                                                                                            |
| Wer reicht ein?        | Niemand. Der Lauf hat den Auslöser `zeitplan` (`flow_runs.ausloeser`) und keinen Einreicher; die Freigaberegeln ohne Einreicher gelten wie bei jedem Lauf ohne `einreicher`. Besitzer des Laufs ist, wem der Livestand-Schlüssel der App gehört, solange sein Konto aktiv ist; ist es gelöscht oder stillgelegt, der älteste aktive Admin. Ein Zeitplan, der nach einem Personalwechsel still stünde, wäre das Gegenteil von unbeaufsichtigt.                                                                                                                                                                                                                                                                                 |
| Argumente              | Keine. Ein Flow mit einem Pflichtargument ohne Vorgabe kann nicht nach Zeitplan laufen; sein Termin wird mit diesem Grund übersprungen und steht so auf der Seite der App.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Auf der Seite der App steht je Flow mit Zeitplan der **nächste Lauf in Worten**
(„morgen um 06:00 Uhr", in der Zeit des Geräts), ein Knopf „Zeitplan
pausieren" / „fortsetzen" und, wenn der letzte Termin nachgeholt oder
übersprungen wurde, ein Satz dazu. Ein Lauf nach Zeitplan trägt in der Liste der
Läufe die Marke „Zeitplan".

## Ereignisse: Flows auf Zuruf der App (M5, 04.10.2026, Kontrakt 13)

Ein Flow, dessen Kopf

```yaml
argumente:
  - { name: nummer, typ: freitext, pflicht: true }
ausloeser:
  - typ: ereignis
    ereignis: beleg.eingegangen
```

nennt, läuft, sobald seine App dieses Ereignis meldet. Die App meldet es über
den Weg, den sie schon hat: ihren Schlüssel (`ARASUL_API_SCHLUESSEL`) an der
externen Schnittstelle. Einen zweiten Kanal zwischen App und Gerät gibt es
nicht.

```http
POST /api/v1/external/ereignisse/beleg.eingegangen      (relativ zur Basis: ereignisse/beleg.eingegangen)
X-API-Key: <ARASUL_API_SCHLUESSEL>
{ "daten": { "nummer": "R-17", "betrag": 42.5 }, "einreicher": "<X-Arasul-User>" }
```

| Frage                  | Regel                                                                                                                                                                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Welche Flows?          | Jeder Flow **derselben App im selben Stand** (der des Schlüssels), der unter `ausloeser` genau diesen Namen nennt. Der Teststand startet seine Flows, der Livestand seine. Eine App kann kein Ereignis einer anderen auslösen.                                                                                   |
| Argumente              | `daten` werden die Argumente mit demselben Namen. Was der Flow nicht deklariert, fällt weg. Werte sind Zeichenketten, Zahlen oder Wahrheitswerte, höchstens 50.                                                                                                                                                  |
| Ein Flow startet nicht | Fehlt ein Pflichtargument, passt eine Auswahl nicht oder ist der Flow ausgeschaltet, startet **dieser** Flow nicht, mit Grund in `nicht_gestartet`. Die anderen starten trotzdem. Ein unerwarteter Fehler steht dort nur als „Der Lauf startete nicht …“; seinen Wortlaut kennt allein das Protokoll des Geräts. |
| Am Lauf                | `flow_runs.ausloeser = 'ereignis'` und der Name in `flow_runs.ereignis` ([Migration 204](../api/DATABASE_SCHEMA.md#flow_runs)). `GET /api/v1/external/flows/runs/:id` nennt beides, die Liste der Läufe auf der Seite der App zeigt die Marke „Ereignis“.                                                        |
| Wer reicht ein?        | Wen die App unter `einreicher` nennt (ein aktives Konto, dem die App freigegeben ist, sonst 400), wie beim Start von Hand. Ohne ihn hat der Lauf keinen Einreicher; Besitzer ist, wem der Schlüssel der App gehört.                                                                                              |
| Antwort                | Gewartet wird nicht. 202 mit `laeufe` (je `flow`, `run_id`) und `nicht_gestartet` (je `flow`, `grund`); hört kein Flow, 200 mit leeren Listen. Die App liest die Läufe unter `flows/runs/:id` nach.                                                                                                              |
| Schlüssel              | Nur der Schlüssel einer App (Bereich `flow:run`); der Schlüssel eines Menschen bekommt 403.                                                                                                                                                                                                                      |

Gemessen am Orin mit `scripts/test/ereignis-und-routen-abnahme.sh` (Ereignis und Routen zusammen, zwei Probe-Apps, ohne Modell): am 04.10.2026 dreimal hintereinander 48 grün, 0 rot.

## Routen von Apps als Werkzeug (M5, 04.10.2026, Kontrakt 13)

Ein Flow ruft Routen der eigenen App und der Apps, die er im Kopf nennt, mit
dem Werkzeug `route_aufrufen`. Was er rufen darf, steht im Kopf unter `routen`:

```yaml
werkzeuge: [route_aufrufen]
routen:
  - { methode: GET, pfad: /info } # die eigene App
  - { app: kunden, methode: POST, pfad: /eintrag, zweck: Legt einen Eintrag an }
  - { app: kunden, methode: GET, pfad: '/kunden/{nummer}' } # {name} = ein Wegstück
schritte:
  - name: eintragen
    typ: werkzeug
    werkzeug: route_aufrufen
    parameter:
      app: kunden
      methode: POST
      pfad: /eintrag
      daten: ['nummer={{nummer}}', 'quelle=beleg'] # oder JSON-Text
```

Der Pfad ist der, den die App selbst sieht (ohne `/apps/<id>/api`), wie bei
`abschluss.route`. Das Gerät prüft bei jedem Aufruf, in dieser Reihenfolge:

1. **Genannt.** Methode und Pfad passen zu einem Eintrag unter `routen` für
   genau diese App. Sonst: `Route abgewiesen: POST /loeschen der App kunden
steht nicht unter "routen" im Kopf des Flows`.
2. **Zugang.** Der Mensch des Laufs darf die Ziel-App im Stand des Laufs
   benutzen, dieselbe Freigabe wie im Browser (`app_members`). Der Mensch des
   Laufs ist der Einreicher, sonst das Konto, dem der Lauf gehört (bei Zeitplan
   und Ereignis ohne Einreicher der Besitzer des Schlüssels der App). Sonst:
   `Route abgewiesen: <name> hat keinen Zugang zur App kunden (live): …`.
3. **Die App selbst.** Die Ziel-App bekommt den Aufruf über ihren Container
   im Netz `arasul-apps`, im selben Stand, mit `X-Arasul-User` und
   `X-Arasul-Role` dieses Menschen (wie von Traefik), dazu `X-Arasul-Lauf` und
   `X-Arasul-App` (die rufende App). Sie entscheidet mit ihren eigenen Regeln;
   eine Antwort außer 2xx ist ein Fehler.

**Keine neue Tür.** Das Gerät schickt kein Geheimnis mit, kein
`ARASUL_ABSCHLUSS_TOKEN` und keinen Schlüssel: eine Route, die nur das Gerät
rufen darf (der Abschluss), bleibt für den Flow einer anderen App zu. Kein
Host, kein Port und keine Adresse kommt aus den Parametern, Weiterleitungen
folgt das Gerät nicht. Ins Internet kommt eine App weiter nur über
`verbindungen`, ein Flow gar nicht.

In einem Werkzeug-Schritt beendet eine Abweisung den Lauf als `fehler`, der
Grund steht im Lauf (`Schritt „eintragen" fehlgeschlagen: Route abgewiesen: …`)
und am Schritt. Ruft das Modell das Werkzeug selbst, bekommt es den Grund als
Antwort. Die Antwort der App (höchstens 8000 Zeichen) ist die Ausgabe des
Schritts und steht späteren Schritten als `{{eintragen}}` zur Verfügung.
`daten` geht bei GET und DELETE als Abfrage, sonst als JSON-Körper.

Beim Einspielen weist das Gerät ab: `route_aufrufen` ohne `routen`, `routen`
ohne das Werkzeug, eine Route der eigenen App ohne `backend` im Manifest.
Ob eine andere App da ist, prüft es erst beim Aufruf: sie darf später kommen.

## Betriebsart (Plan 023 I2)

Ein Flow fragt **nie** zwischendurch. Fehlt eine Angabe, trifft er eine
Annahme und schreibt sie mit (Annahmen-Protokoll oben). Das Feld
`betriebsart` wird im Kopf weiter angenommen, damit vorhandene Flow-Dateien
gültig bleiben; `rueckfragen` wirkt seit dem 06.10.2026 wie `autonom`. Das
Werkzeug `frage_nutzer`, über das ein Flow in `rueckfragen` anhielt, ist an
diesem Tag gefallen: beantworten ließ sich die Frage nur über eine Route, die
keine Oberfläche rief.

## Freigaben (Phase C7)

Ein Flow kann anhalten und um Freigabe bitten (Werkzeug `freigabe_anfordern`).
Die Anfrage liegt in der Tabelle `approvals` bei der Standardperson der Stufe,
sonst bei jedem mit Zugang; ohne Antwort läuft **nichts** weiter, der Lauf
endet.

```yaml
schritte:
  - name: freigeben
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter:
      titel: Wochenbericht für KW {{woche}} freigeben
      zusammenhang: '{{entwurf}}'
      frist_minuten: 60
```

Der Lauf steht dann auf **`wartend`**. Seit M5 (04.10.2026) sieht **jeder** auf
der Startseite unter **„Für Sie"** die Anfragen, die bei ihm liegen (Abschnitt
„Stufen und Standardperson" unten), gebaut aus dem Muster `Freigabe` aus
`packages/marken` (Liste, Einzelansicht, Bestätigen, Ablehnen mit Pflichtgrund,
wer entschied, Frist) — dasselbe Muster, mit dem eine App ihre Freigaben zeigt.
An der Kachel der App steht höchstens eine Zahl. „Für Sie" ist ein Posteingang:
eine Zeile je Anfrage mit App, Gegenstand und seit wann; **ein Klick öffnet die
App beim Vorgang** (`?freigabe=<nummer>`), wenn sie im Manifest `zeigt_freigaben`
erklärt, **sonst die Freigabe in Arasul selbst** ([APP-PAKET.md](APP-PAKET.md#tieflink-in-die-app-und-rückfall-im-gerät-kontrakt-12-m5-04102026)).
Beide Male steht die Ansicht der Freigabe mit **Bestätigen** und **Ablehnen**
(Ablehnen mit Pflichtgrund) da. Die Zahl am Haus der Aktivitätsleiste zählt
dieselbe Liste; die Statusleiste trägt keine Zahl mehr.

Über die Schnittstelle sind es dieselben Wege:
`GET /api/freigabe-anfragen`, dann
`POST /api/freigabe-anfragen/:id/bestaetigen` oder `…/ablehnen`
(Begründung Pflicht). Danach:

| Entscheidung  | Lauf                                                    |
| ------------- | ------------------------------------------------------- |
| bestätigt     | läuft **ab dem angehaltenen Schritt** weiter            |
| abgelehnt     | endet als `abgebrochen`, die Begründung wird sein Grund |
| nichts, Frist | endet als `abgelaufen`                                  |

**Der Flow nennt keine Person und keine Rolle** (Entscheidung vom 27.08.2026).
Er beschreibt die Sache; wer entscheiden darf, steht in `app_members` — dieselbe
Freigabe, mit der jemand die App überhaupt benutzen darf. Eine Freigabe gehört
deshalb immer einer App: ein Flow der Plattform kann keine anfordern und
bekommt einen Satz, der das sagt.

### Vier Augen (J35, 25.09.2026)

Den Kreis enger ziehen kann die **App**, beim Start des Laufs — nicht die
Flow-Datei und nicht das Modell (ein Werkzeug-Parameter, den das Modell setzt,
wäre eine Regel, die es auch weglassen kann):

```json
POST /api/v1/external/flows/beleg-buchen/run
{
  "args": { "beleg": "4711" },
  "wait_for_result": false,
  "einreicher": "anna",
  "freigabe": { "ohne_einreicher": true, "entscheider": { "rolle": "admin" } }
}
```

| Feld                                      | Wirkung                                                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `einreicher`                              | Wer den Lauf ausgelöst hat — der Benutzername aus `X-Arasul-User`. Muss die App freigegeben haben.      |
| `freigabe.ohne_einreicher: true`          | Seit M5 ohne eigene Wirkung: der Einreicher entscheidet **nie** (403), auch ohne. Braucht `einreicher`. |
| `freigabe.entscheider: {"rolle":"admin"}` | Nur Administratoren, denen die App freigegeben ist.                                                     |
| `freigabe.entscheider: {"konten":[…]}`    | Nur diese Konten; jedes muss die App freigegeben haben.                                                 |

Die Regel engt `app_members` ein, sie erweitert nie. Bleibt danach niemand,
der entscheiden könnte, weist der Start mit `400` ab — statt eine Freigabe
anzulegen, die einen Tag lang in ihre Frist läuft. Sie gilt für jede Freigabe
des Laufs und steht an Lauf und Anfrage (Migration 185); `GET
/api/v1/external/freigaben` nennt je Anfrage `einreicher`, `ohne_einreicher`
und `entscheider`. Die Übersicht zeigt »eingereicht von …« und ein Zeichen
»Vier Augen« oder »Benannt«. Der Kontrakt nennt beides unter `freigaben`.

**Eine frisch eingespielte App startet noch keinen Lauf mit Einreicher** (J47,
am 29.11.2026 am Orin gemessen, Vorlage aus dem Kit 0.89.0): ohne Freigabe in
`app_members` ist der Einreicher kein Konto der App (`400`, »kein aktives Konto,
dem die App … freigegeben ist«), und mit nur einem freigegebenen Konto ist der
Kreis leer (`400`, »der Kreis ist leer«), weil der Einreicher nie selbst
entscheidet. Es braucht mindestens zwei Konten mit Zugang. Die Anfrage der
Vorlage ist in Ordnung (`freigabeAnfragen.test.js`); die Sätze des Geräts
sollte die App dem Menschen zeigen, statt »das Gerät hat abgelehnt« zu sagen.

Die Frist wählt der Lauf in dieser Reihenfolge: `frist_minuten` am Schritt,
sonst die `frist_minuten` der benannten **Stufe** (`parameter.stufe`, Stufen
im Flow-Kopf, Kontrakt 8), sonst `FLOW_FREIGABE_FRIST_MINUTEN` (Vorgabe 10080 =
sieben Tage). Höchstens ein Jahr. Eine Stufe, die der Flow nicht führt, weist
der Schritt mit einem Satz ab. Das Warten kostet keine GPU: die Sperre
umschließt einen einzelnen Modellaufruf, nicht den ganzen Lauf.

### Stufen und Standardperson (M5, 04.10.2026)

Ein Flow kann seine Freigaben in **benannten Stufen** anfordern; zwischen den
Stufen arbeitet er autonom weiter. Die Stufen stehen im Kopf (`stufen`,
Kontrakt 8), der Freigabe-Schritt nennt seine mit `parameter.stufe`:

```yaml
stufen:
  - name: pruefung
    bezeichnung: Prüfung
  - name: leitung
    bezeichnung: Leitung
    frist_minuten: 2880
schritte:
  - name: pruefen
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter: { titel: 'Beleg {{beleg}} prüfen', stufe: pruefung }
  - name: zeichnen
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter: { titel: 'Beleg {{beleg}} zeichnen', stufe: leitung }
```

**Der Flow nennt weiter keine Person** (Beschluss 27.08.2026). Wer in einer
Stufe zuerst gefragt wird, setzt der **Administrator** je App und Stufe, an
genau einer Stelle: auf der Seite der App in der Verwaltung, Abschnitt
„Freigabestufen" (`GET`/`PUT /api/apps/:id/stufen`, Tabelle
`app_stufen_personen`, Migration 195). Zwei Flows derselben App mit derselben
Stufe teilen die Person. Daraus folgt:

| Fall                                     | die Freigabe liegt …                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------ |
| neu, Stufe mit Standardperson            | bei der Standardperson (wenn sie aktiv ist, Zugang hat, nicht eingereicht hat) |
| neu, ohne Standardperson oder ohne Stufe | bei allen mit Zugang; der Admin sieht einen Hinweis                            |
| jemand mit Zugang übernimmt              | bei ihm                                                                        |
| jemand mit Zugang gibt weiter            | bei dem, an den er gibt (nur an jemanden mit Zugang, nie an den Einreicher)    |
| die Person verliert den Zugang           | wieder bei allen mit Zugang                                                    |

**Entscheiden kann nur, bei dem sie liegt** (sonst `409` mit dem Namen, und wer
im Kreis steht, übernimmt sie zuerst). **Wer eingereicht hat, entscheidet nie**
(`403`), seit M5 unabhängig von `ohne_einreicher`; er kann sie auch weder
übernehmen noch bekommen. Beides prüft das Backend in derselben Anweisung, die
schreibt (`freigabeAnfragen.kreis`, `beiIhm`), nicht nur die Oberfläche.

Die Startseite zeigt unter „Für Sie" nur, was bei mir liegt
(`GET /api/freigabe-anfragen`), mit „Weitergeben an …" je Karte; was bei anderen
liegt, steht zugeklappt darunter mit „Übernehmen"
(`GET /api/freigabe-anfragen/bei-anderen`). Die Zahl am Haus zählt nur die
erste Liste. Eine App liest `liegt_bei` unter `GET /api/v1/external/freigaben`
und in `freigabe` am Lauf; setzen kann sie es nicht.

Gemessen am Orin: `scripts/test/stufen-standardperson-abnahme.sh`.

### Entscheider je Stufe (J64, 06.12.2026, Kontrakt 16)

Die Standardperson wird nur **zuerst** gefragt; jeder im Kreis kann
übernehmen. In echten Abläufen entscheidet eine Stufe oft genau **ein**
Mensch oder eine Rolle („über 400 € der Inhaber“, „über 1.500 € die
Leitung“). Dafür setzt der Administrator auf derselben Seite je Stufe einen
**Entscheider**: eine Person mit Zugang zur App oder die Rolle `admin`
(`PUT /api/apps/:id/stufen/:stufe/entscheider`, Tabelle
`app_stufen_entscheider`, Migration 220). Der Flow nennt weiter keine Person.

| Fall                                             | jede neue Freigabe der Stufe …                                                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Entscheider ist eine Person                      | hat sie als einzigen Kreis und liegt bei ihr                                                                                     |
| Entscheider ist die Rolle `admin`                | hat die Administratoren mit Zugang als Kreis                                                                                     |
| die App hat beim Start Konten oder Rolle genannt | Kreis = beides zugleich (enger, nie weiter); bleibt niemand, entsteht keine Anfrage und der Lauf endet als `fehler` mit dem Satz |
| der Entscheider hat eingereicht                  | Vier Augen gelten weiter: die Anfrage verfällt sofort, der Lauf endet als `fehler` mit dem Satz                                  |

Jeder andere bekommt beim Entscheiden oder Übernehmen `403` mit dem Satz,
wer dran ist: „Die Stufe „Inhaber“ entscheidet nur probe-j36-a, und Sie sind
es nicht.“ Auch der Einreicher hört, wer entscheiden kann. Die Anfrage trägt
eine Abschrift (`approvals.stufe_entscheider`: `{konto}` oder `{rolle}`), den
Kreis selbst schreibt das Gerät in `entscheider_ids` / `entscheider_rolle`,
dieselben Spalten wie die Regel des Laufs. Offene Freigaben behalten den
Kreis, mit dem sie angelegt wurden.

### Weiche: benannte Ausgänge (J64, 06.12.2026, Kontrakt 16)

Die erste Entscheidung in einem echten Ablauf ist oft keine Freigabe, sondern
eine **Wahl** („Labor oder Praxis“, „Hausmeister oder Handwerker“). Ein
`freigabe_anfordern`-Schritt kann dafür zwei bis fünf **Ausgänge** tragen:

```yaml
schritte:
  - name: pruefen
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter:
      titel: 'Reklamation {{nummer}}: Labor oder Praxis?'
      stufe: pruefung
      ausgaenge: [Labor, Praxis]
```

Aus dem Wort wird die Kennung (`Labor` → `labor`, `Zurück zur Klärung` →
`zurueck_zur_klaerung`); zwei gleiche Kennungen, ein einziger oder mehr als
fünf Ausgänge weist das Gerät beim Einspielen ab. Wer entscheidet, sieht je
Ausgang einen Knopf (Muster `Freigabe` ab Bibliothek 6.2.0) und bestätigt mit
`POST /api/freigabe-anfragen/:id/bestaetigen` und `{ "ausgang": "labor" }`
(Kennung oder Wort); ohne Ausgang oder mit einem fremden antwortet das Gerät
`400` mit den möglichen. **Ablehnen** bleibt möglich und beendet den Lauf.

Der gewählte Ausgang steht **an der Anfrage** (`approvals.ausgang`) und **am
Lauf** (`flow_runs.ausgang`), in derselben Anweisung. Der Lauf geht danach
weiter, die Ausgabe des Schritts beginnt mit `Ausgang „Labor" (labor) gewählt
von …`. Je Ausgang einen anderen **Folge-Flow** startet die **App**: sie liest
`ausgang` unter `GET /api/v1/external/flows/runs/:id` oder `GET
/api/v1/external/freigaben?lauf=<id>` und startet den passenden Flow. Die
bedingte Stufe hängt so am richtigen Zweig und nicht am Ja.

**Begründung zum Ausgang (J65, Kontrakt 17).** Wer einen Ausgang wählt, kann
eine Begründung dazuschreiben (freiwillig, auch bei Ja). Sie geht mit
`{ "ausgang": "labor", "begruendung": "…" }` an `…/bestaetigen` und steht an der
Anfrage (`begruendung`) und am Lauf (`ausgang_begruendung`), lesbar wie die
Begründung einer Ablehnung. Kennt die Weiche keinen Ausgang `nein`, `ablehnen`
oder `abgelehnt`, kennt der Flow kein Nein: Muster `Freigabe` und die Freigabe
des Dashboards zeigen dann keinen Knopf „Ablehnen“. Ja/Nein-Flows und alte
Flows bleiben unverändert. Gemessen am Orin: `scripts/test/ausgang-begruendung-abnahme.sh`.

**Ja/Nein ist der Sonderfall mit zwei Ausgängen:** eine Anfrage ohne
`ausgaenge` nennt unter `GET /freigaben` `ausgang: "ja"` (bestätigt) oder
`"nein"` (abgelehnt). Alte Flows laufen unverändert, am Lauf bleibt `ausgang`
dort `null`.

Gemessen am Orin: `scripts/test/weiche-abnahme.sh` (Probe-App
`tests/probe-weiche`).

### Arten: autonom und Ergebnis bestätigen (M5, 04.10.2026)

Der Flow-Kopf nennt, welche Arten er kann (`arten`, Kontrakt 8); **welche gilt,
schaltet der Admin je Flow** auf der Seite der App in der Verwaltung
(`PUT /api/apps/:id/flows/:name/art`). Gewählt werden kann nur, was der Kopf
nennt, alles andere weist das Backend mit `400` ab. Die Wahl liegt in
`flow_settings.art` (Migration 196), überlebt ein Update, gilt **ab dem nächsten
Lauf** und steht im Sicherheitsprotokoll (`flow_art_gesetzt`). Ohne Wahl gilt die
erste Art im Kopf, ohne `arten` `autonom`.

| Art                    | am Ende des Laufs                                                                                                                                                                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `autonom`              | nichts: der Lauf wird `fertig`, die Ausgabe geht weiter                                                                                                                                                                                                                                                                   |
| `ergebnis_bestaetigen` | der Lauf hält an (`wartend`), eine Freigabe „Ergebnis bestätigen: <Flow>" liegt in der letzten Stufe des Flows (ohne `stufen`: ohne Stufe), das Ergebnis steht als Zusammenhang dabei. Erst nach der Bestätigung entsteht ein Ausgabedokument und wird der Lauf `fertig`; eine Ablehnung oder der Fristablauf beendet ihn |

Das Ergebnis steht im Prüfpunkt (`flow_runs.fortsetzung`, `ende`): nach einem
Neustart geht der Lauf mit **genau dem Ergebnis** weiter, das der Mensch sah,
ohne dass die Schritte noch einmal laufen. Endet die Kette ohnehin mit einem
`freigabe_anfordern`-Schritt, kommt keine zweite Freigabe hinzu.

**Erkennend oder erzeugend** — die Regel ist eine einzige und steht hier und im
Kontrakt (`flow_frontmatter.regeln`):

- Ein Flow **erkennt**, wenn mindestens ein `subagent`-Schritt
  `faehigkeiten.bild: true` nennt (er liest ein Bild oder einen Scan). Dieser
  Schritt legt bei **fehlender oder unsicherer Erkennung** eine Freigabe mit dem
  Grund „Erkennung unsicher: Feld X" an, **auch in `autonom`**, bevor der nächste
  Schritt läuft. Fehlend ist ein deklariertes Feld der Rolle ohne Wert, unsicher
  eines, das die Rolle im JSON unter `unsicher` (Liste von Feldnamen) nennt, und
  kam gar kein JSON zurück oder scheiterte die Rolle, gelten alle Felder als
  unsicher. Das Gerät hängt der Rolle dazu einen Satz an den Prompt. **In der
  Art `ergebnis_bestaetigen`** (seit Kontrakt 14) legt der erkennende Schritt
  diese Freigabe **immer** an, auch wenn alles sicher erkannt ist, mit den
  Feldern und dem Titel „Ergebnis bestätigen: <Flow>"; sie ist die Bestätigung
  des Laufs, am Ende kommt **keine zweite** (Fremdtest 06.10.2026: zwei
  Freigaben für einen Beleg). Die Freigabe liegt in der ersten Stufe des
  Flows, sonst ohne Stufe; sie steht als Schritt mit `automatisch` im Protokoll
  und zählt nicht zur Kette (die Wiederaufnahme überspringt sie).
- Ein Flow **erzeugt** (Texte, Dokumente), wenn kein Schritt ein Bild liest. Er
  läuft autonom oder mit Freigabe von Anfang an, **nie mit stillem Rückfall**: das
  Gerät schaltet nie von sich aus um, die Art bleibt, was der Admin gewählt hat.

Gemessen am Orin: `scripts/test/arten-abnahme.sh`. Seit dem 04.10.2026 rechnen
`texte` und `beleg` dort mit einer festen Antwort der Probe-App statt mit dem
echten Modell (siehe unten, „Abnahmen ohne Modell").

### Korrekturfelder: Vorschlag und Änderung (M5, 04.10.2026)

Wer eine Erkennung freigibt, korrigiert lieber ein Feld, als abzulehnen und neu
zu starten. Welche Felder ein Mensch in der Freigabe ändern darf, **erklärt die
App**, in der Rolle, die erkennt (Kontrakt 10):

```yaml
rollen:
  - name: leser
    ergebnis: { felder: [betrag, datum], aenderbar: [datum] }
    prompt: Lies den Beleg.
schritte:
  - name: lesen
    typ: subagent
    rolle: leser
    auftrag: Lies den Beleg {{beleg}}.
    faehigkeiten: { bild: true }
    original: 'api/belege/{{beleg}}.png' # relativ zur Adresse der App
```

Die Freigabe aus der Erkennung (Abschnitt „Arten" oben) trägt dann die Felder,
wie die KI sie vorschlug, je Feld `unsicher`, `fehlend` und `aenderbar`, zu
Prüfendes zuerst (`approvals.felder`, Migration 197), und das Original als
Adresse der App (`/apps/<id>/api/belege/4711.png`, im Teststand
`/apps/<id>/test/…`). Die **Ansicht der Freigabe** ist das Muster `Freigabe`
aus `packages/marken` (ab 5.4.0), in Arasul unter „Für Sie" und in jeder App,
die die Bibliothek von `/marken/6/` lädt:

- in der Liste statt „Bestätigen" der Knopf **„Prüfen"**: wer bestätigt, soll
  die Felder gesehen haben;
- einzeln das **Original links**, zoombar (`Dokumentanzeige`, Bild oder PDF),
  die **Felder rechts**; was zu prüfen ist, steht oben mit **„prüfen"**, nie
  mit einer Prozentzahl; änderbar ist nur, was die App erklärt;
- oben ein **Satz, was bisher geschah** (frühere Stufen desselben Laufs, wer
  bestätigte, wie viele Felder er änderte), die früheren Stufen klappen auf;
- nach der Entscheidung steht wieder die **Liste** da.

Bestätigt wird mit `POST /api/freigabe-anfragen/:id/bestaetigen` und
`{ "felder": { "datum": "01.10.2026" } }`. Ein Feld, das die App nicht als
änderbar erklärt, weist das Backend mit `400` ab, die Freigabe bleibt offen.
**Gespeichert** wird je geändertem Feld der Vorschlag der KI, der neue Wert,
wer und wann (`approvals.korrekturen`), in derselben Anweisung wie die
Entscheidung. **Der weitere Lauf arbeitet mit dem neuen Wert:** die Ausgabe des
erkennenden Schritts wird nach der Bestätigung aus den Feldern der Anfrage neu
gebildet (dieselbe Form `feld: wert`, die die Rolle geliefert hätte), im
laufenden Prozess, nach einem Neustart und beim „Ab Fehler wiederholen" (dort
aus den Freigaben des alten Laufs), für jeden übernommenen erkennenden Schritt.
**Und der Lauf weiß, was geändert wurde** (07.10.2026): am Orin stand nach einer
Korrektur von 23,80 auf 23,90 im Satz des Flows „keine menschlichen
Änderungen". Der Wert kam an, nur die Kennzeichnung fehlte. Jetzt bekommt jeder
folgende Schritt den Auftrag mit einem eigenen Abschnitt „Änderungen durch einen
Menschen" (Schritt, Feld, Vorschlag der KI, neuer Wert), ebenso die Synthese am
Ende; wer die Stelle selbst setzen will, schreibt `{{aenderungen}}` in den
Auftrag. Ohne Korrektur steht dort nichts. Das gilt im laufenden Prozess, nach
einem Neustart und beim „Ab Fehler wiederholen". Geprüft gegen echtes Postgres
in `__tests__/pg/korrekturImKontext.test.js`. Am Orin mit dem echten Modell gemessen
(07.10.2026, `scripts/test/korrektur-kontext-abnahme.sh`, 27 von 27): der Satz des
nächsten Schritts nannte „von 23,80 Euro auf 23,90 Euro korrigiert".

Im Protokoll des Laufs bleibt der
Vorschlag am Schritt der Rolle stehen; der Freigabe-Schritt nennt darunter
„Geändert: datum: „" (Vorschlag) → „01.10.2026" (bernd)". Die Läufe-Ansicht der
Verwaltung zeigt beides als Tabelle (Feld, Vorschlag der KI, Geändert, wer,
wann), die App liest es unter `GET /api/v1/external/freigaben`.

**Grenzen, ehrlich benannt:** Felder trägt nur die Freigabe **aus der
Erkennung**. In der Art `ergebnis_bestaetigen` kommt sie seit Kontrakt 14
immer, auch wenn alles sicher erkannt ist; in `autonom` nur bei fehlender oder
unsicherer Erkennung. Eine spätere Stufe (`freigabe_anfordern`) zeigt den
Text, keine Felder. Ein Original, das nach dem Einsetzen kein Pfad relativ zur
App ist (`..`, Schema, Leerzeichen, `%`, `?`, `#`), fällt weg: ohne Kontrakt-14-Original
entsteht die Freigabe ohne Bild, mit Original hält der Lauf mit dem Grund
„Original fehlt" an (Abschnitt unten).

### Das Original lesen (M5, 06.10.2026, Kontrakt 14)

Bis Kontrakt 13 war `original` nur die Anzeige links in der Freigabe; das
Modell bekam den Auftrag als Text. Im Fremdtest vom 06.10.2026 antwortete es
„Fehlt Beleg", und der Kunde musste das Modell anweisen, immer „unsicher" zu
melden, um überhaupt Felder zu bekommen. Seit Kontrakt 14 **liest das Modell
das Original**:

1. **Holen.** Vor dem Modellaufruf holt das Gerät die Datei über die Adresse
   der App, im Stand des Laufs (Teststand und Livestand getrennt), mit
   denselben Pfaden wie bisher (relativ zur App). Ein Pfad unter `api/` geht
   an das Backend der App: `GET` an ihren Container im Netz `arasul-apps`
   (ohne `api/`), mit `X-Arasul-User` und `X-Arasul-Role` des Menschen des
   Laufs (Einreicher, sonst Besitzer) und nur, wenn er die App in diesem Stand
   benutzen darf, dazu `X-Arasul-Lauf` und `X-Arasul-App`; kein Geheimnis,
   keine Weiterleitung, 30 Sekunden. Jeder andere Pfad ist eine Datei des
   Frontends, aus dem Ordner, den Arasul selbst ausliefert
   (`apps/dashboard-backend/src/services/flows/original.js`).
2. **Umwandeln.** Erkannt wird an den ersten Bytes, nicht am Namen. PNG und
   JPEG gehen unverändert ans Modell. Ein PDF rendert der Document-Indexer
   (`POST /pdf-seiten`, PyMuPDF) in seine **ersten 3 Seiten** als PNG (lange
   Kante höchstens 1600 Pixel); das Modell bekommt dazu den Satz, welche
   Seiten es sieht. Höchstens **10 MB** je Original.
3. **Modell.** Die Bilder gehen als `images` an das Modell des Schritts, wenn
   es Bilder liest (`supports_vision_input`), sonst an das Bildmodell des
   Geräts (`bildvorgabe`, am Orin `gemma4:e4b`); ein Textmodell bekommt nie
   ein Bild. Hat der Administrator den Flow auf ein externes Modell gestellt
   (D4), geht das Bild dorthin mit, als Bildteil im OpenAI-Format: das ist
   seine Entscheidung für diesen Flow, nicht die des Schritts. Im Protokoll steht am
   Schritt der Rolle unter `input.original`, was sie bekam (Pfad, Art,
   Seiten, Größe, Modell), nie das Bild selbst.
4. **Scheitern ist ein Grund.** Fehlt das Original (404, nicht erreichbar,
   kein Backend), ist es zu groß, kein PNG, JPEG oder PDF, lässt sich das PDF
   nicht öffnen, hat der Mensch des Laufs keinen Zugang zur App oder liegt am
   Gerät kein Bildmodell, ruft das Gerät **kein Modell** auf. Der Lauf hält
   mit einer Freigabe an: Titel `Original fehlt`, `Original zu groß`,
   `Original nicht lesbar`, `Original nicht abrufbar` oder `Kein Bildmodell am
Gerät`, der Grund als Satz im Zusammenhang, die Felder leer und als fehlend
   markiert. Bestätigt ein Mensch (mit den Feldern, die er ändern darf), geht
   der Lauf damit weiter; lehnt er ab, endet er.

Ohne `original` (jedes Paket bis Kontrakt 13) bleibt alles, wie es war.

**Der Titel des Laufs.** Zwei Karten „Erkennung unsicher: Felder konto,
buchungstext" waren im Handtest nicht zu unterscheiden. Ein Lauf trägt jetzt
einen kurzen `titel` (`flow_runs.titel`, Migration 211): die App gibt ihn beim
Start mit (`POST …/flows/:name/run` oder `…/ereignisse/:name`, höchstens 120
Zeichen), sonst bildet der erkennende Schritt ihn aus den ersten drei erkannten
Werten in der Reihenfolge von `ergebnis.felder` („Deutsche Post, 4,95,
01.10.2026"). Er steht vorn an jeder Freigabe des Laufs (`<titel> – <Grund>`),
in „Für Sie" wie in der App.

Gemessen am Orin: `scripts/test/original-abnahme.sh` (Beispielbeleg als PNG
und als PDF mit `gemma4:e4b`: Betrag, Datum und Lieferant kommen aus dem Bild,
nicht aus dem Auftrag).

Gemessen am Orin: `scripts/test/korrektur-abnahme.sh`.

### Abschluss: Übergabe an die App (M5, 04.10.2026, Kontrakt 11)

Nach der letzten Stufe übergibt der Flow sein Ergebnis an eine **Route der
eigenen App**. Abgeschlossen ist der Lauf erst, wenn die App den Empfang
bestätigt; sonst steht er auf **nicht übergeben**, mit dem Knopf „erneut".

```yaml
abschluss:
  route: /abschluss/beleg
```

Die Route ist ein Pfad des **Backends der App**, so wie die App ihn sieht (ohne
`/apps/<id>/api`): führender `/`, Buchstaben, Ziffern und `. _ ~ - /`, ohne Host,
Schema, Abfrage, `..` und `//`. Eine App ohne `backend` kann sie nicht
anbieten; ein Paket, dessen Flow `abschluss` nennt, wird dann abgewiesen.
Ohne `abschluss` ändert sich nichts: der Lauf wird `fertig` wie vorher.

**Der Weg.** Das Gerät ruft den Container der App im Netz `arasul-apps`
(`arasul-app-<id>-<stand>`, Port aus dem Manifest), ohne Traefik und ohne
Browser, `POST` mit JSON, Zeitlimit 30 Sekunden (fest, keine Einstellung).
Weiterleitungen folgt es nicht. Woran die App den Aufruf als den des Geräts
erkennt, steht im Kopf `Authorization: Bearer <ARASUL_ABSCHLUSS_TOKEN>`: ein
Geheimnis je App und Stand, aus dem Schlüssel des Geräts abgeleitet (HMAC), der
App beim Einspielen als Umgebungsvariable mitgegeben und nirgends gespeichert.
Eine schon laufende App bekommt es erst mit dem nächsten Einspielen.

**Der Inhalt.** `lauf` (Nummer), `flow`, `app`, `stand`, `argumente`, `ergebnis`
(Text), `felder` (je Feld der **geltende** Wert, also mit der Korrektur eines
Menschen; `null` ohne Erkennung), `korrekturen` (je Feld `feld`, `vorschlag`,
`wert`, `von`, `am`; `null` ohne) und `angenommen`. Dazu die Köpfe
`Idempotency-Key: arasul-lauf-<nummer>` und `X-Arasul-Lauf`. Die Lauf-Nummer ist
die Kennung: die App legt ein Ergebnis zu einer Nummer **nur einmal** an, derselbe
Aufruf kommt bei „erneut" noch einmal.

**Der Zustand.**

| Moment                              | Lauf                                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| Letzte Stufe fertig, Aufruf läuft   | `laeuft`; Ergebnis und `abschluss.route` stehen schon in `flow_runs`                       |
| Die App antwortet mit 2xx           | `fertig`, `abschluss.uebergeben_am` gesetzt                                                |
| 3xx, 4xx, 5xx, Zeitlimit, nicht da  | `nicht_uebergeben`, `error` nennt den Grund, `abschluss` zählt Versuche                    |
| „erneut" (Admin), die App antwortet | `fertig`, ohne dass die Schritte neu laufen; sie bekommt dieselben Daten, dieselbe Kennung |
| „erneut", die App stört noch        | bleibt `nicht_uebergeben`, ein Versuch mehr                                                |
| Backend startet neu, Aufruf lief    | `nicht_uebergeben` (nicht `fehler`): das Ergebnis steht in der Datenbank                   |
| Abbruch                             | `abgebrochen`, auch aus `nicht_uebergeben`                                                 |

Bei der Art **Ergebnis bestätigen** kommt der Aufruf nach der Bestätigung, nie
davor. Ein Lauf, der scheiterte oder abgebrochen wurde, übergibt nichts.

**„Erneut"** ist `POST /api/apps/:id/laeufe/:runId/erneut` (Admin, nur bei
`nicht_uebergeben`, sonst `409`) und ein Knopf in der Läufe-Ansicht der App und
im Lauf in der Verwaltung. Die App sieht den Zustand über
`GET /api/v1/external/flows/runs/:id` (`status`, `abschluss`).

Gemessen am Orin: `scripts/test/abschluss-abnahme.sh`, Probe-App
`tests/probe-abschluss` (Route mit Schalter für 503, langsam, Schweigen).

### Abnahmen ohne Modell

Eine Abnahme misst das Gerät, nicht ein Modell. Wo ein Flow nur ein vorgegebenes
JSON wiedergeben soll, stellt die Abnahme ihn über den Weg des Administrators
auf ein **externes Modell** um, das die Probe-App selbst ist
(`PUT /api/apps/:id/flows/:name/modell`, `extern.basis_url` =
`http://arasul-app-<id>-live:8080/v1`). Ihre Route `/v1/chat/completions`
antwortet, was im Auftrag zwischen `<<<` und `>>>` steht. Rolle,
Ergebnis-Vertrag, Erkennung, Freigabe und Fortsetzung laufen wie immer durch
das Gerät; nur die Antwort ist fest. `<<<HTTP 500>>>` lässt den Aufruf scheitern (nur
`tests/probe-arten`). So in `tests/probe-arten` und
`tests/probe-korrektur`, `tests/probe-abschluss`.

### Ein wartender Lauf überlebt Neustart und Update (M5, 03.10.2026)

Wartet ein Lauf der **deklarierten Schritt-Kette** (`schritte`) auf eine
Freigabe, steht sein Halt in der Datenbank und nicht mehr nur im Speicher:
`flow_runs.fortsetzung` nennt den Schritt der Kette (Index und Name), die
Ausgaben der Schritte davor stehen in `flow_run_steps`, die Anfrage mit ihrer
Frist in `approvals`. Daraus folgt:

| Ereignis                                        | Lauf                                                                 |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| Backend startet neu, Frist läuft noch           | bleibt `wartend`, die Frist wird neu gestellt                        |
| Bestätigung danach                              | läuft in **derselben** Lauf-Zeile ab dem angehaltenen Schritt weiter |
| Ablehnung danach                                | endet als `abgebrochen`                                              |
| Frist verstrich, während das Backend stillstand | endet beim Hochfahren als `abgelaufen`                               |
| Bestätigt, Prozess starb vor dem Fortsetzen     | wird beim Hochfahren fortgesetzt                                     |
| Abbruch durch einen Menschen nach dem Neustart  | endet als `abgebrochen`, die Anfrage schließt als `verfallen`        |

Die Wiederaufnahme führt die Schritte vor dem Halt **nicht noch einmal** aus:
ihre Ausgaben kommen aus dem Protokoll des Laufs (`berechneVorabErgebnisse`,
dieselbe Zuordnung wie bei „Ab Fehler wiederholen"), der Freigabe-Schritt wird
mit demselben Text geschlossen, den das Werkzeug im Prozess geliefert hätte.
Lässt sich etwas nicht eindeutig zuordnen (die Flow-Datei wurde während des
Wartens geändert, eine Ausgabe fehlt), endet der Lauf als `fehler` mit einem
Satz, der das sagt — nie mit einem geratenen Schritt. Wo der Lauf danach rechnet,
steht seit seinem Start fest
([Ohne lokale KI](#ohne-lokale-ki-und-wenn-eine-rolle-scheitert-j67)).

**Grenzen, ehrlich benannt:**

- Ein Lauf, der **läuft**, überlebt keinen Neustart. Das gilt auch für den
  Augenblick nach der Bestätigung, bis er wieder wartet oder fertig ist.
- **Nicht fortsetzbar** ist eine Freigabe, die aus der modellgetriebenen
  Werkzeug-Schleife (kein `schritte`), aus einer Rolle (Unteragent) oder aus
  einem Schritt mit `iterationen` > 1 oder `wiederhole_ueber` kommt. Dort steht
  `flow_runs.fortsetzung` auf `NULL`, der Lauf endet beim Neustart wie bisher
  als `fehler`, seine Anfrage als `verfallen`, und `POST …/bestaetigen` meldet
  `fortgesetzt: false`. Der Grund: die Nachrichten der Werkzeug-Schleife sind
  zwar reines JSON, aber ihr Halt liegt MITTEN in einer Runde (andere Aufrufe
  derselben Runde sind schon ausgeführt, der haltende steht offen), und ein
  Unteragent trägt dazu den Zustand seiner eigenen Schleife und seiner Eltern.
  Beides müsste nach jedem Werkzeugaufruf abgelegt und mitten in der Runde
  wieder aufgenommen werden; das ist nicht gebaut.
- Die Änderungsübersicht eines fortgesetzten Laufs beginnt beim Fortsetzen; was
  vor dem Halt geändert wurde, bleibt aus dem ersten Teil erhalten.
- Das Zeitlimit des Flows (`grenzen.zeitlimit_s`) beginnt nach dem Halt neu;
  das Modell kann ein anderes sein, wenn das Standardmodell inzwischen wechselte.

## Verwandte Dokumentation

- API: [`API_REFERENCE.md`](../api/API_REFERENCE.md), Abschnitt **Flows**
  (Routen, Datei-Format, `verfuegbar`-Flag).
- Umgebungsvariablen: [`ENVIRONMENT_VARIABLES.md`](../ENVIRONMENT_VARIABLES.md),
  Abschnitte **Werkzeug-Schleife** und **Flows**.
- Datenbank: [`DATABASE_SCHEMA.md`](../api/DATABASE_SCHEMA.md), Tabellen
  `flow_runs`, `flow_run_steps` und `approvals`.
