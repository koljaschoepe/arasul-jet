# Das App-Paket: was hineingehört und wie der Schlüssel entsteht

> Phase C5 des Umbaus vom 26.08.2026. Diese Seite ist für den, der eine App
> baut — mit dem Ara-Kit oder von Hand. Was eine App **ist**, steht in
> [APPS.md](APPS.md); die Endpunkte im Einzelnen in
> [API_REFERENCE.md](../api/API_REFERENCE.md#deploy-für-das-ara-kit-phase-c5).

Ein Partner bringt eine App auf ein Gerät, indem er ein **Paket** an eine
Schnittstelle schickt. Er braucht dafür keinen SSH-Zugang, kein Passwort und
keine Sitzung — nur einen API-Schlüssel, den der Betreiber ihm gibt und
jederzeit wieder nehmen kann.

```bash
tar czf paket.tgz -C meineapp .

curl -k -X POST https://arasul.local/api/v1/external/apps \
  -H "x-api-key: $ARASUL_SCHLUESSEL" \
  -F "paket=@paket.tgz"
```

Das Gerät packt aus, prüft, legt unter `/arasul/apps/<id>/<version>/` ab, **baut
das Backend-Image aus dem Dockerfile im Paket**, startet den Container und
trägt die Version als **Teststand** ein. Antwort `201`.

## Was hineingehört

```
meineapp/
  app.json              das Manifest, Fassung 1 — siehe APPS.md
  frontend/
    index.html          FERTIG gebaut. Das Gerät liefert aus, es baut keine Seite.
    …
  backend/
    Dockerfile          Der Bauplan. Gebaut wird AM GERÄT.
    …                   sein Kontext
  flows/
    bericht.md          Ein Flow der App (C6): YAML-Kopf, darunter der Auftrag.
    …
  nachweis.json         Der Nachweis des Kit-Ablaufs. PFLICHT seit J45 (unten).
```

`frontend`, `backend` und `flows` heißen so, weil das Manifest es sagt
(`frontend.verzeichnis`, `backend.bauen.verzeichnis`, `flows.verzeichnis`); wer
andere Namen will, schreibt sie dort hinein. Eine App braucht mindestens eines
von `frontend` und `backend`; `flows` ist immer freiwillig.

**`app.json` liegt im Wurzelverzeichnis des Archivs.** Gepackt wird der
_Inhalt_ des Ordners (`tar czf paket.tgz -C meineapp .`), nicht der Ordner
selbst (`tar czf paket.tgz meineapp/`). Sonst weiß das Gerät nicht, welcher der
Ordner der richtige ist, und weist das Paket mit genau diesem Hinweis ab.

## Was nicht hineingehört

| Was                                    | Warum nicht                                                                                                                                                                                                                                                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ein fertiges Image** (`docker save`) | Ein Image-Tar ist ein Dateisystem, das niemand mehr liest, bevor es läuft — und es ist für **eine** Architektur gebaut. Ein x86-Laptop kann für einen ARM64-Jetson kein brauchbares Tar bauen, ohne dass es jemand merkt.                                                                           |
| **Symlinks und Hardlinks**             | Sie können aus dem Zielordner herauszeigen. `frontend/geheim -> /arasul/config/.env` wäre eine Datei, die Arasul anschließend jedem Freigegebenen ausliefert. Das Paket wird abgewiesen, nicht bereinigt: eine App, der still etwas fehlt, lässt den Partner den Fehler in seinem Quelltext suchen. |
| **Gerätedateien, Sockets, FIFOs**      | Haben in einem App-Paket keinen denkbaren Zweck.                                                                                                                                                                                                                                                    |
| **`node_modules/`**                    | Kein Verbot, aber die Grenzen greifen: 200 MB Archiv, 500 MB ausgepackt, 20 000 Einträge. Ein `.dockerignore` im Bau-Kontext hilft ohnehin mehr als ein großes Paket.                                                                                                                               |
| **Geheimnisse in `backend.umgebung`**  | Das Manifest liegt im Paket **und** im Repository des Partners. Den API-Schlüssel setzt das Gerät (unten).                                                                                                                                                                                          |
| **Ein `ordner:` in einer Flow-Datei**  | `ordner` sind absolute Pfade am Gerät. Ein Paket könnte `/arasul/config` deklarieren und die Umgebungsdatei mit `dateien_lesen` ausliefern lassen. Der Speicher einer App ist ihre Datenbank (seit H7) und kein Ordner am Gerät; ein solcher Flow wird abgewiesen.                                  |

## Die Flows im Paket (seit Kontrakt 2, Phase C6)

Bis C5 war `flows` im Manifest eine Liste von Namen und damit eine
**Forderung** — das Paket brachte keine Flow-Datei mit. Seit C6 ist es ein
Verzeichnis und damit eine **Lieferung**:

```json
"flows": { "verzeichnis": "flows" }
```

```markdown
---
name: bericht
beschreibung: Fasst die Woche zusammen.
modell: qwen3:14b-q8
argumente:
  - name: woche
    typ: freitext
    pflicht: true
---

Fasse die Woche {{woche}} in fünf Sätzen zusammen.
```

Das Gerät registriert sie beim Einspielen **je App und Stand**; der Namensraum
ist die App. Geprüft wird **vor** dem Bau des Images: eine kaputte YAML-Zeile
findet sich in Millisekunden, ein Image zu bauen dauert am Jetson Minuten.

| Regel                                 | Antwort bei Verstoß                                 |
| ------------------------------------- | --------------------------------------------------- |
| Der **Dateiname ist der Name**        | `400`, wenn `name:` im Kopf etwas anderes sagt      |
| Mit `flows` muss der Ordner da sein … | `400` „verspricht Flows … gibt es den Ordner nicht" |
| … und wenigstens eine `.md` enthalten | `400` „keine einzige .md-Datei"                     |
| Kein `ordner:` (siehe oben)           | `400` mit Begründung                                |
| Höchstens 50 Flows je Paket           | `400`                                               |

**Das Modell steht im Kopf** (`modell:`) und ist der Vorschlag des Partners.
Der Administrator am Gerät darf es je Flow überschreiben; seine Entscheidung
liegt in der Datenbank und **nicht in der Datei** und überlebt deshalb jedes
App-Update. Ein Partner muss dafür nichts tun und darf nichts dagegen tun.

Gestartet wird ein Flow über die externe Schnittstelle mit dem Schlüssel, den
das Gerät der App beim Einspielen mitgibt (`ARASUL_API_SCHLUESSEL`, C4):

```bash
curl -k -X POST https://arasul.local/api/v1/external/flows/bericht/run \
  -H "x-api-key: $ARASUL_API_SCHLUESSEL" \
  -H 'content-type: application/json' \
  -d '{"args":{"woche":"34"}}'
```

**Nur eigene Flows.** Der Schlüssel trägt App und Stand; gesucht wird mit
beiden. Eine App kann den Flow einer anderen nicht einmal benennen.

### Ein Schritt, der auf einen Menschen wartet (seit Kontrakt 3, Phase C7)

Ein Flow aus einem Paket darf `freigabe_anfordern` deklarieren. Der Lauf hält
dann an (`status: wartend`), bis jemand entscheidet, dem die App freigegeben
ist:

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

Bestätigt: der Lauf läuft ab dem angehaltenen Schritt weiter. Abgelehnt: er
endet als `abgebrochen` mit der Begründung. Niemand entscheidet bis zur Frist:
`abgelaufen`. Die App **liest** den Stand mit ihrem Schlüssel
(`GET /api/v1/external/freigaben?lauf=<id>`) und entscheidet nicht selbst — eine
App, die ihre eigene Freigabe erteilen könnte, wäre keine.

Der Flow nennt dabei **keine Person und keine Rolle**. Wer entscheiden darf,
ist eine Sache des Kunden (`app_members`), nicht des Partners.

## Der App-Standard ist Pflicht (J45, 20.11.2026)

Bis zum 19.11.2026 warnte das Gerät nur. Seit J45 nimmt
`POST /api/v1/external/apps` nur ein Paket an, das

1. **auf der Bibliothek steht:** eine App mit Frontend nennt in `app.json`
   unter `marken` die Hauptzahl des Geräts (`"5"`) oder eine Kopie derselben
   Hauptzahl (`"5.2.0"`);
2. **Tests mitbringt**, die gegen diesen Stand grün liefen, und
3. **den Nachweis des Kit-Ablaufs trägt:** `nachweis.json` in der Wurzel,
   geschrieben vom Kit beim `--build` (seit Kit-PR 119).
4. **ein Symbol nennt** (seit 21.11.2026, J51): `symbol` in `app.json`, das
   Bild in der Leiste. Nur beim Ausrollen geprüft; laufende Apps bleiben
   unberührt, ihnen gibt der Administrator in der Verwaltung eines.

Sonst weist das Gerät das Paket mit `400` ab, **bevor es baut**, mit einem
Satz je Grund. Das Kit zeigt diese Sätze dem, der baut; die Codes stehen in
`details.standard`. **Einen Schalter daran vorbei gibt es nicht.**

Das Format des Nachweises gehört dem Kit: Formatblatt
`.ara/knowledge/nachweis.de.md` im Ara-Kit, Schema 1. Das Gerät prüft genau
nach diesem Blatt, in dessen Reihenfolge und mit dessen Codes
(`apps/dashboard-backend/src/services/app/appStandard.js`), so wie das Kit
vor jedem `--deploy` (`verify` mit `ort: "paket"`). Ein Paket, das am
Rechner besteht, besteht am Gerät.

| Code                 | Das Gerät weist ab, wenn                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| `fremder-container`  | Kein Frontend und ein fertiges Image statt eines eigenen Baus (trägt laut Blatt keinen Nachweis)   |
| `symbol-fehlt`       | `app.json` nennt kein `symbol` (seit 21.11.2026, J51; nur beim Ausrollen, laufende Apps unberührt) |
| `bibliothek-fehlt`   | Die App hat ein Frontend und nennt unter `marken` keine Fassung                                    |
| `bibliothek-alt`     | `marken` nennt eine andere Hauptzahl als die des Geräts                                            |
| `unlesbar`           | `nachweis.json` ist kein JSON-Objekt                                                               |
| `fehlt`              | Es gibt keine `nachweis.json`: nicht über den Ablauf gebaut                                        |
| `schema`             | `schema` ist nicht 1                                                                               |
| `siegel`             | Das Siegel passt nicht zur Datei: von Hand geändert                                                |
| `kennung`, `version` | `app` oder `version` ist nicht die des Manifests: andere App oder früherer Bau                     |
| `paket-fehlt`        | `inhalt.paket` fehlt                                                                               |
| `paket-geaendert`    | Die Prüfsumme des Pakets, wie es ankam, ist nicht `inhalt.paket`: nach dem Bau geändert            |
| `schritt-fehlt`      | Einer von `interview`, `bau`, `test` fehlt (etwa eine Vorführung ohne Plan)                        |
| `reihenfolge`        | Die Zeiten der drei Schritte fallen                                                                |
| `tests-fehlen`       | Keine Testdatei oder kein Fall gezählt                                                             |
| `tests-rot`          | Der letzte Testlauf war nicht grün                                                                 |
| `tests-veraltet`     | Die Tests liefen gegen einen anderen Stand des Quelltexts                                          |
| `bau-veraltet`       | Der Schritt `bau` steht auf einem anderen Quelltext als der Nachweis                               |
| `bibliothek`         | `bibliothek.marken` im Nachweis ist nicht `marken` im Manifest                                     |

**Was der Mensch tut**, steht im Blatt des Kits: fast immer `--build` noch
einmal (lässt die Tests laufen und schreibt den Nachweis neu), bei `fehlt` und
`schritt-fehlt` vorher einen Plan aktiv setzen. Wo eine App steht, sagt
`node .ara/tools/app.mjs --app <name> --nachweis`.

**Ausgenommen ist genau eine App:** die Werkstatt (`werkstatt`, bis
22.11.2026 `entwickler-cockpit`). Sie kommt mit dem Gerät und nicht über das
Kit, und ihre Kennung ist für Pakete ohnehin vergeben, die alte ebenso. **Fremde Container** weist das Gerät ab, bis entschieden ist, wie
fremde Projekte als App kommen.

**Der Nachweis ist kein Schutz gegen Fälschung** (Entscheidung 20.11.2026):
wer das Blatt kennt, kann die Prüfsummen selbst bilden. Er fängt Versehen ab,
eine nach dem Bau geänderte Datei, eine kopierte App, vergessene Tests.
Darum steckt am Gerät kein Schlüssel und keine Signatur.

**Nicht rückwirkend.** Die Prüfung greift beim Ausrollen. Stände, die vorher
kamen, laufen weiter; die Seite der App in der Verwaltung zeigt je Fassung
„erfüllt den Standard" oder was fehlt (`standard` in `GET /api/apps/:id`).

**Im Kontrakt** steht die Pflicht als Satz in `paket.regeln` und als Block
`paket.nachweis` (Datei, Schema, Ausnahmen, Codes). Die Kontraktversion bleibt
14: das Kit schreibt und prüft den Nachweis schon, eine 15 hielte nur jedes
Kit an, das bis 14 zählt.

**Abnahmen dieses Repos** bauen ihre Wegwerf-Pakete von Hand und stempeln sie
vor dem Packen mit `scripts/test/nachweis-stempeln.mjs`. Das ist kein Weg
vorbei am Gerät, sondern das Blatt ein zweites Mal gerechnet.

## Der Weg einer Version

```
POST   /api/v1/external/apps                       →  Teststand
                                                       /apps/<id>/test/
POST   /api/v1/external/apps/<id>/schalten
       {"ziel":"live"}                             →  Livestand
                                                       /apps/<id>/
       {"ziel":"zurueck"}                          →  die Version davor
DELETE /api/v1/external/apps/<id>?bestaetigung=<id>
GET    /api/v1/external/apps/<id>/protokoll?stand=test&zeilen=200
```

**Ein Deploy rollt immer in den Teststand.** Einen Parameter dafür gibt es
nicht. Live schaltet ein Mensch, und das ist keine Bequemlichkeitsfrage: der
Livestand ist das, womit die Belegschaft arbeitet.

**Eine Version, die gerade live ist, wird nicht überschrieben** (`409`). Die
Dateien liegen je Version und nicht je Stand; dieselbe Nummer noch einmal zu
schicken hieße, die Seite zu tauschen, mit der gerade jemand arbeitet, ohne dass
jemand geschaltet hätte. Eine neue Fassung bekommt eine neue Nummer — dafür sind
Versionsnummern da.

**`zurueck` ist ein Tausch**, keine Einbahnstraße: was live war, wird die vorige
Version. Wer ein zweites Mal `zurueck` ruft, ist wieder da, wo er angefangen
hat. Die Erinnerung nach dem Zurückschalten zu löschen hätte den Fall „ich habe
zu früh zurückgeschaltet" unumkehrbar gemacht, und genau in diesem Fall drückt
jemand hastig Knöpfe.

**`DELETE` fragt zurück.** Die Rückfrage einer Schnittstelle ist kein Dialog,
sondern ein Wort, das der Aufrufer abtippen muss: `?bestaetigung=<id>`. Es
fallen beide Container **mitsamt ihren Volumes**, beide Stände, alle Freigaben
und die Schlüssel der App. Die Ordner unter `/arasul/apps/<id>/` gehen mit;
nur `&dateien=false` lässt sie liegen (bis 04.10.2026 war es umgekehrt, und nach
`app.mjs --remove` blieb sechsmal ein Paketordner liegen). Laufende und
wartende Läufe der App enden als `abgebrochen` mit dem Grund „App entfernt“,
ihre offenen Freigaben als `verfallen`.

**Das Protokoll des Containers liest das Kit selbst** (seit 06.10.2026, kein
SSH): `GET /api/v1/external/apps/<id>/protokoll` mit `app:deploy` gibt die
letzten Zeilen (Vorgabe 200, höchstens 1000) des Teststandes oder mit
`?stand=live` des Livestandes, dazu ob der Container läuft, wie oft er neu
gestartet ist und mit welchem Rückgabewert er zuletzt endete. Das ist der erste
Blick, wenn im Teststand eine leere Seite oder ein `502` steht. Jeder Wert aus
der Umgebung des Containers (Schlüssel, Datenbankadresse, eigene Werte aus
`backend.umgebung`) ist geschwärzt, denn die Antwort landet im Verlauf eines
Agenten. Die Kontraktversion bleibt 14: ein Kit findet den Weg unter
`endpunkte`.

## Der Schlüssel

Der Deploy hängt an einem API-Schlüssel mit dem Bereich **`app:deploy`**. Er
steht in derselben Tabelle wie jeder andere Schlüssel (`api_keys`), gehört dem
Administrator des Geräts. Er gilt, bis ihn jemand widerruft, oder bis zu seinem
Ablaufdatum, wenn er eines hat.

**In der Oberfläche** (seit 0.22.0): **Verwaltung → Gerät → Schlüssel für das
Ara-Kit** zeigt jedem Administrator alle gültigen, mit Herkunft und letzter
Nutzung, auch den aus der Einrichtung. Dort legt man einen an, ersetzt einen
bisherigen und widerruft.

**Am Gerät**, auch direkt nach der Installation und ohne Anmeldung:

```bash
cd ~/arasul/arasul-jet
bash scripts/util/kit-schluessel.sh anlegen "Kit von Firma Meier"
bash scripts/util/kit-schluessel.sh liste
bash scripts/util/kit-schluessel.sh widerrufen aras_ab12cd3
```

**Über die Schnittstelle**, wenn der Administrator ohnehin angemeldet ist:

```bash
curl -X POST https://arasul.local/api/v1/external/api-keys \
  -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"name":"Kit von Firma Meier","allowed_endpoints":["app:deploy"]}'
```

**Der Klartext erscheint genau einmal.** In der Datenbank steht nur der
bcrypt-Abdruck. Wer ihn verliert, legt einen neuen an und widerruft den alten;
nachschlagen geht nicht, und das ist der Sinn der Sache. **Ein neuer entwertet
keinen alten**: in der Oberfläche wählt man beim Anlegen, welchen er ersetzt, am
Gerät nennt `anlegen`, was im selben Bereich weiter gilt.

Den Schlüssel der **Erstinstallation** legt der Bootstrap selbst an, damit ein
Partner ihn im einen Moment bekommt, in dem er am Gerät steht. Er steht dann an
zwei Orten: auf der Konsole am Ende des Bootstraps und in
**`config/secrets/erstausgabe.txt`** (Rechte `600`) — zusammen mit dem
Startpasswort des Administrators. Die Datei ist nach dem Lesen zu löschen
(`shred -u config/secrets/erstausgabe.txt`); sie sagt das in ihrer ersten Zeile.
Er läuft nicht ab und gilt, bis ihn jemand widerruft; installiert das Ara-Kit,
legt es einen eigenen an und widerruft ihn selbst.
Siehe [../ops/AUSLIEFERUNG.md](../ops/AUSLIEFERUNG.md#die-erstausgabe-was-der-bootstrap-einmal-sagt).

`app:deploy` steht **nicht** in den Vorgabe-Bereichen
(`apps/dashboard-backend/src/config/apiBereiche.js`). Der Schlüssel, den das
Gerät jeder App beim Einspielen selbst mitgibt (`ARASUL_API_SCHLUESSEL`, Phase
C4), trägt ihn also nicht: keine App ersetzt eine andere — und sich selbst auch
nicht durch etwas anderes.

**`system:update`** (J39) ist der zweite Bereich dieser Art und steckt **nicht**
in `app:deploy`: er erlaubt, das Gerät selbst auf eine neue Fassung zu bringen
und wieder zurück (`GET/POST /api/v1/external/update`, `POST …/update/zurueck`;
Ablauf in [../ops/AUSLIEFERUNG.md](../ops/AUSLIEFERUNG.md#das-geraet-aktualisiert-sich-selbst-j39)).
Der Kontrakt nennt die Wege unter `endpunkte` und den Bereich unter
`schluessel.bereiche`; die Kontraktversion blieb dabei bei 7, weil nichts, was ein Kit
oder eine App bisher tat, sich ändert. Den Schlüssel dafür legt ein Administrator
für den Anlass an (`scripts/util/kit-schluessel.sh anlegen <Name> system:update`)
und widerruft ihn danach.

**`feedback:agent`** (J43, 20.11.2026) ist der dritte: er liest die
Rückmeldungen einer App und setzt ihren Stand
(`GET /api/v1/external/apps/:id/rueckmeldungen`, `GET …/:nr/bild`,
`PATCH …/:nr`). Ein eigener Schlüssel, damit einer, der nur ausrollen darf,
keine Meldungen mit Namen von Mitarbeitern liest. Der Kontrakt nennt die Wege
unter `endpunkte` und die Regeln im Abschnitt `rueckmeldungen`; die
Kontraktversion bleibt bei 14, weil sich nichts ändert, worauf sich ein Kit
bisher verlassen hat. Bilder gehen nur mit, wenn der Admin es je App erlaubt.
Beispiele und Fehlerfälle:
[RUECKMELDUNG.md](RUECKMELDUNG.md#schnittstelle-für-das-kit).

## Korrekturfelder: Kontrakt 10 (M5, 04.10.2026)

Zwei freiwillige Felder im Flow-Kopf, beide für eine Freigabe aus der
Erkennung ([FLOWS.md](FLOWS.md#korrekturfelder-vorschlag-und-änderung-m5-04102026)):

| Wo                              | Feld        | Form                                                                                                    |
| ------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------- |
| Rolle, unter `ergebnis`         | `aenderbar` | Liste von Feldnamen aus `felder`: was ein Mensch in der Freigabe ändern darf                            |
| Schritt (`subagent` mit `bild`) | `original`  | Pfad relativ zur Adresse der App, mit Platzhaltern (`api/belege/{{beleg}}.png`), ohne `/`, `..`, Schema |

Ohne `aenderbar` zeigt die Freigabe die Felder nur. Ein `aenderbar`, das ein
Feld außerhalb von `felder` nennt, und ein `original` an einem Schritt, der kein
Bild liest, weist das Gerät mit Grund ab. `POST /api/freigabe-anfragen/:id/bestaetigen`
nimmt `felder` (Name → neuer Wert); ein nicht änderbares Feld ist `400`.
`GET /api/v1/external/freigaben` nennt je Anfrage `felder`, `felder_schritt`,
`korrekturen` und `original`. Der Kontrakt trägt dazu je eine Regel in
`flow_frontmatter.regeln` und in `freigaben.regeln`.

**Kontraktfassung 10:** Rolle und Schritt sind `.strict()`, ein Kit, das gegen 9
prüft, wiese beide Felder als unbekannt ab. Das Kit hebt
`KIT_CONTRACT_VERSIONS` auf 10, bevor es auf ein solches Gerät einspielt, und
kann `aenderbar`/`original` in seiner Vorlage für erkennende Flows erklären.
Ein Paket von Kontrakt 9 rollt unverändert aus.

## Abschluss über die App: Kontrakt 11 (M5, 04.10.2026)

Ein freiwilliges Feld im Flow-Kopf, `abschluss: { route }`, und eine
Umgebungsvariable ([FLOWS.md](FLOWS.md#abschluss-übergabe-an-die-app-m5-04102026-kontrakt-11)):

| Wo                    | Feld / Name              | Form                                                                                                 |
| --------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------- |
| Flow-Kopf             | `abschluss.route`        | Pfad des Backends der App, wie die App ihn sieht: führender `/`, ohne Host, Abfrage, `..`, `//`      |
| Umgebung des Backends | `ARASUL_ABSCHLUSS_TOKEN` | Geheimnis, das die App im Kopf `Authorization: Bearer` des Geräts erwartet; je App und Stand, stabil |

Nach der letzten Stufe ruft das Gerät die Route mit `POST` und JSON auf (`lauf`,
`flow`, `app`, `stand`, `argumente`, `ergebnis`, `felder`, `korrekturen`,
`angenommen`) und dem Kopf `Idempotency-Key: arasul-lauf-<nummer>`. **Die App
bestätigt mit 2xx**; alles andere, auch Schweigen über 30 Sekunden, lässt den
Lauf auf `nicht_uebergeben` stehen, bis ein Admin „erneut" auslöst. Die App prüft
das Geheimnis (sonst `401`) und legt ein Ergebnis zu einer Lauf-Nummer nur einmal
an. Das Manifest braucht ein `backend`, sonst weist das Gerät das Paket ab.

**Kontraktfassung 11:** der Kopf ist `.strict()`, ein Kit, das gegen 10 prüft,
wiese `abschluss` als unbekannt ab. **Folge fürs Kit:** `KIT_CONTRACT_VERSIONS`
in `.ara/tools/lib/contract.mjs` auf 11 heben, bevor es auf ein solches Gerät
einspielt, und der Vorlage die Route samt Prüfung des Geheimnisses und der
Idempotenz beibringen. Ein Paket von Kontrakt 10 rollt unverändert aus; ein
laufender App-Container bekommt `ARASUL_ABSCHLUSS_TOKEN` erst mit dem nächsten
Einspielen.

## Die Erkennung liest das Original: Kontrakt 14 (M5, 06.10.2026)

Gefunden im Fremdtest vom 06.10.2026: das Modell eines erkennenden Schritts
bekam nur den Auftrag als Text und antwortete „Fehlt Beleg"; Felder zum Ändern
gab es nur bei „unsicher", und `--felder` mit `ergebnis_bestaetigen` ergab zwei
Freigaben. Die Regeln im Einzelnen stehen in
[FLOWS.md](FLOWS.md#das-original-lesen-m5-06102026-kontrakt-14).

| Wo                              | Feld / Verhalten   | Form                                                                                                                                                                     |
| ------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Schritt (`subagent` mit `bild`) | `original`         | Wie seit Kontrakt 10; jetzt holt das Gerät die Datei und gibt sie dem Bildmodell. PNG, JPEG oder PDF (die ersten 3 Seiten), höchstens 10 MB                              |
| Flow mit `ergebnis_bestaetigen` | eine Prüfung       | Ein erkennender Schritt legt seine Freigabe immer an, mit den Feldern; am Ende kommt keine zweite                                                                        |
| Start eines Laufs               | `titel`            | Freiwillig, höchstens 120 Zeichen, auch bei `ereignisse/<name>`; sonst aus den erkannten Feldern. Steht vorn an jeder Freigabe des Laufs, `GET flows/runs/:id` nennt ihn |
| Fehlendes Original              | Freigabe mit Grund | `Original fehlt`, `Original zu groß`, `Original nicht lesbar`, `Original nicht abrufbar`, `Kein Bildmodell am Gerät`; kein Modellaufruf, Felder leer                     |

**Kontraktfassung 14:** der Start ist `.strict()`, ein Kit, das gegen 13 prüft,
wiese `titel` ab; und eine Vorlage, die für `--felder` einen eigenen Schritt
`entscheiden` (`freigabe_anfordern`) anhängt, bekommt in der Art
`ergebnis_bestaetigen` weiterhin zwei Prüfungen. **Folge fürs Kit** (eine
eigene Kit-Karte): `KIT_CONTRACT_VERSIONS` auf 14, das Wissen (`app.md`) sagt,
dass das Modell das Original liest und wo es liegen darf, Gerüst und
`--new --felder` lassen den Schritt `entscheiden` weg. Ein Paket von Kontrakt 13
rollt unverändert aus: ohne `original` liest das Modell wie bisher nur den
Auftrag.

## Ereignisse und Routen von Apps: Kontrakt 13 (M5, 04.10.2026)

Zwei Dinge, beide aus dem Abschnitt „Flows und Freigaben“ des Zielbilds:
Auslöser „bei einem Ereignis der App“ und Werkzeuge „dazu die Routen der
eigenen App und der Apps, die der Flow im Kit nennt, geprüft gegen deren
Rechte“. Die Regeln im Einzelnen stehen in
[FLOWS.md](FLOWS.md#ereignisse-flows-auf-zuruf-der-app-m5-04102026-kontrakt-13)
und [FLOWS.md](FLOWS.md#routen-von-apps-als-werkzeug-m5-04102026-kontrakt-13).

| Wo                | Feld / Weg                                   | Form                                                                                                                                                   |
| ----------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Schnittstelle     | `POST ereignisse/<name>` (relativ zur Basis) | Mit `ARASUL_API_SCHLUESSEL`, Bereich `flow:run`; Körper `{"daten": {…}, "einreicher": "…"}`, beides freiwillig; 202 mit `laeufe` und `nicht_gestartet` |
| Flow-Kopf         | `ausloeser[].ereignis`                       | Der Name, auf den der Flow hört (seit Kontrakt 8 in der Form, seit 13 mit Wirkung)                                                                     |
| Flow-Kopf         | `routen`                                     | Liste, je Eintrag `methode`, `pfad` (wie `abschluss.route`, `{name}` für ein Wegstück), optional `app` und `zweck`; höchstens 20                       |
| Flow-Werkzeug     | `route_aufrufen`                             | `app` (leer = eigene), `methode`, `pfad`, `daten`; nur mit `routen`, und `routen` nur mit dem Werkzeug                                                 |
| Aufruf an die App | Köpfe                                        | `X-Arasul-User`, `X-Arasul-Role` (der Mensch des Laufs), `X-Arasul-Lauf`, `X-Arasul-App` (die rufende App); kein Geheimnis                             |

**Ein Ereignis** startet jeden Flow derselben App im selben Stand, der darauf
hört, mit `daten` als Argumenten; der Lauf trägt den Auslöser `ereignis` und
den Namen. **Eine Route** ruft das Gerät nur, wenn sie unter `routen` für genau
diese App steht und der Mensch des Laufs (Einreicher, sonst der Besitzer des
Laufs) die Ziel-App im Stand des Laufs benutzen darf; sonst endet der Schritt
mit `Route abgewiesen: …` im Lauf. Die Ziel-App sieht den Aufruf wie einen über
Traefik und entscheidet mit ihren eigenen Regeln.

**Kontraktfassung 13:** der Kopf ist `.strict()` und die Werkzeuge sind eine
feste Liste; ein Kit, das gegen 12 prüft, wiese `routen` und `route_aufrufen`
als unbekannt ab. **Folge fürs Kit:** `KIT_CONTRACT_VERSIONS` in
`.ara/tools/lib/contract.mjs` auf 13 heben, bevor es auf ein solches Gerät
einspielt, und der Vorlage beibringen, wie eine App ein Ereignis meldet
(`ereignisse/<name>` mit ihrem Schlüssel und `einreicher` aus `X-Arasul-User`).
Ein Paket von Kontrakt 12 rollt unverändert aus.

## Tieflink in die App und Rückfall im Gerät: Kontrakt 12 (M5, 04.10.2026)

Ein Klick in „Für Sie" auf der Startseite führt je nach Manifest an zwei Orte.

```json
{ "zeigt_freigaben": true }
```

**Mit `zeigt_freigaben: true`** erklärt die App, ihre Freigaben selbst zu
zeigen. Die Startseite öffnet sie beim Vorgang, indem sie den Rahmen auf
`/apps/<id>/?freigabe=<nummer>` (Test: `/apps/<id>/test/?freigabe=<nummer>`)
lädt; in der Adresse der Shell steht dasselbe als
`/workspace/app/<id>[/test]?freigabe=<nummer>`. `<nummer>` ist die Nummer der
Anfrage (`GET /api/v1/external/freigaben`, Feld `id`). **Die App liest
`freigabe` aus ihrer Adresse** und zeigt die Ansicht der Freigabe (das Muster
`Freigabe` aus `@marken`) für diese Anfrage. Ein anderer Vorgang lädt den
Rahmen neu.

**Ohne das Feld, oder mit `false`,** gilt „zeigt nicht selbst" — so steht es
bei jeder App vor Kontrakt 12. Dann öffnet ein Klick die Freigabe **in Arasul**,
mit demselben Baustein `Freigabe` (Original links zoombar, Felder rechts,
„prüfen" oben, änderbare Felder nach Kontrakt 10, Bisheriges, frühere Stufen,
Bestätigen, Ablehnen mit Begründung, Weitergeben, Übernehmen), und danach steht
wieder die Liste da. Die Regeln des Backends gelten unverändert (Einreicher bei
vier Augen `403`, `liegt_bei` `409`); der Rückfall ist keine zweite
Entscheidung, nur eine zweite Stelle, an der sie getroffen wird. Das Gerät liest
das Feld aus dem Manifest des Standes, zu dem die Anfrage gehört
(`app_staende.manifest`); `GET /api/freigabe-anfragen` nennt es je Anfrage als
`app_zeigt_freigaben`.

**Kontraktfassung 12:** das Manifest ist `.strict()`, ein Kit, das gegen 11
prüft, wiese `zeigt_freigaben` als unbekannt ab. **Folge fürs Kit:**
`KIT_CONTRACT_VERSIONS` in `.ara/tools/lib/contract.mjs` auf 12 heben, bevor es
auf ein solches Gerät einspielt, und der Vorlage das Feld beibringen: eine App
mit eigener Freigabe-Ansicht trägt `zeigt_freigaben: true` ein, sonst
entscheidet das Gerät an ihrer Stelle. Ein Paket von Kontrakt 11 rollt
unverändert aus. **Wirkung auf bestehende Apps:** `belege` 0.3.0 liest
`?freigabe=` nicht und trägt das Feld nicht; ihre Freigaben gehen ab diesem
Stand in Arasul auf.

## „Neu“ aus dem Plus und die Stufen einer Fach-App (J61, M7, 30.11.2026)

**`?neu=1`.** Das Plus der Shell (im Dock, am Handy oben rechts) öffnet die
Auswahl „Neu aus jeder App“: oben die drei Apps, in denen diese Person zuletzt
über „Neu“ angelegt hat (im Browser gemerkt, je Person), darunter alle
weiteren. Ein Eintrag lädt den Rahmen auf `/apps/<id>/?neu=1` (Test:
`/apps/<id>/test/?neu=1`). **Eine App, die das kennt, öffnet gleich ihr
Formular „Neu“** und nimmt den Schlüssel danach aus ihrer Adresse, damit
Neuladen nicht noch einmal ein Formular öffnet. Eine App, die ihn nicht kennt,
zeigt einfach ihre Startseite; nichts bricht. Darum ist das **keine neue
Kontraktfassung**: kein Feld im Manifest, keine Route am Gerät, nur eine Regel
wie `?freigabe=`. Ein Vorgang (`?freigabe=`) erbt `neu` nicht.

**Die Stufen einer Fach-App** (Board am Rechner, Liste mit Stufen am Handy,
Datensatz mit Stufenleiste; Bausteine `Board`, `Stufenleiste`, `Kennzahlzeile`,
`Anhaenge`, `Notizen` ab Bibliothek 6.1.0) stehen im **Code der App**, nicht im
Manifest: der Ablauf in Reihenfolge, die Stufen daneben (`aus`, etwa
„Abgelehnt“, sie fragen beim Ziehen nach dem Grund) und die Stufe der Freigabe
(wer nicht prüfen darf, zieht nichts an ihr vorbei, `darfNach`). Wer die App
baut, legt sie fest; eine Änderung ist eine neue Fassung, und die schaltet ein
Admin live (Fassungen, Live schalten). Das ist der kleinste Vertrag: das Gerät
muss die Stufen nicht kennen, um die App zu betreiben, und ein Feld im
Manifest hieße eine neue Kontraktfassung ohne Not. Erst wenn das Gerät selbst
nach Stufen fragen müsste (etwa eine Auswertung über Apps hinweg), gehört es
ins Manifest.

## Die Suchroute: Datensätze in der Suche des Geräts (J58, M7, 29.11.2026)

Die Suche im Kopf der Shell findet nicht nur Apps, Befehle und Konto, sondern
auch Datensätze der Apps, in der Gruppe „Inhalte“. Dafür nennt eine App eine
Route, und sonst nichts: **kein neues Manifestfeld, keine neue
Kontraktfassung** (die Zahl bleibt 15, nur ein Satz in `app_json.regeln`).

**Die Route melden.** Ein Eintrag im Feld `agent` von `app.json`:

```json
{
  "agent": [
    {
      "method": "GET",
      "path": "suche",
      "purpose": "Datensätze der App suchen",
      "params": [
        { "name": "q", "type": "string", "required": true },
        { "name": "limit", "type": "integer", "required": false }
      ],
      "writes": false
    }
  ]
}
```

**Die Antwort.** `GET /apps/<id>/api/suche?q=<text>&limit=<n>` (Teststand:
`/apps/<id>/test/api/suche`) antwortet

```json
{
  "data": [
    {
      "titel": "Angebot Treppe Sudhaus",
      "unterzeile": "AN-26-087 · Hallmann",
      "art": "Angebot",
      "pfad": "/?nr=17"
    }
  ]
}
```

- Höchstens zehn Treffer. Ein `q` unter zwei Zeichen (nach dem Kürzen) ergibt
  eine leere Liste, kein Fehler.
- `pfad` beginnt mit `/` und gilt unter der Adresse der App; das Gerät setzt ihn
  hinter `/apps/<id>/` und öffnet die App dort. Kein `//`, kein Backslash, kein
  `..`, höchstens 300 Zeichen: sonst wirft die Shell den Treffer weg.
- **Die App filtert nach `X-Arasul-User` und `X-Arasul-Role` genau wie in ihren
  Listen.** Wer einen Datensatz nicht sehen darf, findet ihn nicht. Das Gerät
  prüft das nicht nach, es gibt nur weiter.

**Was das Gerät tut.** `GET /api/apps/meine` nennt je Stand `suche: true`, wenn
das Manifest die Route nennt (`false` sonst; ohne Backend immer `false`). Das
Frontend fragt die Apps mit Route parallel selbst, ohne Proxy (gleiche
Herkunft, Forward-Auth): entprellt, nach etwa 800 ms Abbruch je App, eine
langsame oder fehlerhafte App stört die übrigen nicht. Gesucht wird im
Livestand; für die App, die gerade im Test offen ist, zusätzlich in ihrem
Teststand, die Treffer tragen „(Test)“. Eine App ohne Route erscheint nur als
App.

**Die Werkstatt** hat kein Backend; ihre Meldungen durchsucht das Gerät selbst
(`GET /api/werkstatt/suche`, mit dem Recht in der Werkstatt alle, sonst die
eigenen) und öffnet sie über `?meldung=<nummer>`.

## Die Bibliothek zur Laufzeit: Kontrakt 9 (M5, 03.10.2026)

Eine App **kann** die Bibliothek vom Gerät laden, statt sie als Kopie ins
Paket zu legen. Dann nennt ihr Manifest nur die Hauptzahl:

```json
{ "marken": "6" }
```

und ihr Frontend lädt `/marken/6/marken.css` und `/marken/6/marken.js`. Das
Paket trägt keine Datei der Bibliothek. Der Kontrakt sagt es im Abschnitt
`marken` (Adresse, Verzeichnis `/marken/marken.json`, Eingänge, Import-Weg,
Versionsregel); den Weg für App-Entwickler mit Beispielen beschreibt
[APPS.md](APPS.md#die-bibliothek-zur-laufzeit-m5).

**Freiwillig.** Ein Paket mit Kopie (`"marken": "6.0.0"`) rollt unverändert
aus und bekommt in der Verwaltung weiter die Warnung, sobald es veraltet. Die
Kontraktversion geht trotzdem auf **9**: ein Kit, das gegen 8 prüft, wiese
`"marken": "5"` als ungültige Fassung ab. Das Kit hebt `KIT_CONTRACT_VERSIONS`
auf 9, bevor es auf ein solches Gerät einspielt.

## Neue Felder: Kontrakt 8 (M5, 02.10.2026)

Fünf Felder, die ein Entwickler im Kit nennt und die das Gerät bis Kontrakt 7
als unbekannt abwies (Manifest und Flow-Kopf sind `.strict()`). Die Quelle ist
der Abschnitt „Flows und Freigaben“ in `company/frontend.md` des Überordners; der
Schnitt unten ist die Entscheidung des Geräts dazu, wer abweichen muss, ändert
zuerst diesen Abschnitt.

**Alle Felder sind freiwillig.** Ein Paket von Kontrakt 7 rollt unverändert aus,
ohne dass jemand etwas nachträgt; es wird nichts eingesetzt, wenn ein Feld
fehlt. Die Kontraktversion geht trotzdem auf **8**: ein Kit, das gegen 7 prüft,
wiese die Felder als unbekannt ab, obwohl das Gerät sie nimmt (der Grund von 3,
4 und 7). Das Kit hebt `KIT_CONTRACT_VERSIONS` auf 8, bevor es auf ein solches
Gerät einspielt.

**Annahme, und was schon wirkt.** Das Gerät nimmt die Felder an, prüft sie und weist
Falsches mit lesbarem Grund ab. Die **Stufen** wirken seit M5: Frist je Stufe
(03.10.2026) und Standardperson je App und Stufe (04.10.2026, siehe
[FLOWS.md](FLOWS.md#stufen-und-standardperson-m5-04102026)), die **Arten** seit
dem 04.10.2026 ([FLOWS.md](FLOWS.md#arten-autonom-und-ergebnis-bestätigen-m5-04102026)).
Der **Änderungstext** steht seit dem 04.10.2026 am Teststand und im Dialog
„live schalten" der Verwaltung und wandert beim Schalten mit in den Livestand
([APPS.md](APPS.md#live-schalten-mit-sicherung-m5-04102026)). Der Zeitplaner
läuft seit dem 04.10.2026 (`ausloeser`, unten), die Anzeige des Symbols kommt
mit einer späteren Karte.

| Wo                  | Feld             | Form                                                                                                                                               |
| ------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app.json`          | `symbol`         | Lucide-Name (`file-text`) oder Kürzel (`BE`), siehe [APPS.md](APPS.md#das-manifest-fassung-1)                                                      |
| `app.json`          | `abteilung`      | Freiwillig, seit Kontrakt 15 (J60): kurzer Name (höchstens 40 Zeichen), unter dem der Store die App gruppiert; ohne Feld steht sie unter „Weitere“ |
| Flow-Kopf           | `arten`          | Liste aus `autonom`, `ergebnis_bestaetigen`; mindestens eine, keine doppelt                                                                        |
| Flow-Kopf           | `ausloeser`      | Liste von Objekten mit `typ`: `hand`, `zeitplan`, `ereignis`; höchstens 5                                                                          |
| Flow-Kopf           | `stufen`         | Liste benannter Freigabestufen; höchstens 5                                                                                                        |
| Schritt             | `faehigkeiten`   | Objekt: `text`, `bild`, `werkzeuge` (je Wahrheitswert), `mindestkontext` (Tokens)                                                                  |
| Deploy, neben Paket | `aenderungstext` | Text, 1 bis 1000 Zeichen                                                                                                                           |

```yaml
---
name: beleg-lesen
arten: [autonom, ergebnis_bestaetigen]
ausloeser:
  - typ: hand
  - typ: zeitplan
    zeitplan: '0 6 * * 1-5'
  - typ: ereignis
    ereignis: beleg.hochgeladen
stufen:
  - name: pruefung
    bezeichnung: Prüfung
    frist_minuten: 4320
  - name: leitung
    bezeichnung: Leitung
werkzeuge: [freigabe_anfordern, subagent]
rollen:
  - name: leser
    ergebnis: { felder: [betrag] }
    prompt: Lies den Beleg.
schritte:
  - name: lesen
    typ: subagent
    rolle: leser
    auftrag: Lies {{beleg}}.
    faehigkeiten: { text: true, bild: true, mindestkontext: 8192 }
  - name: freigeben
    typ: werkzeug
    werkzeug: freigabe_anfordern
    parameter: { titel: Beleg prüfen, stufe: pruefung }
---
```

**`arten`** nennt, was der Flow _kann_; der Admin schaltet je Flow zwischen den
genannten (Verwaltung, Seite der App). Ohne Angabe gilt, was bisher galt:
`autonom`; mit Angabe die erste genannte, bis der Admin wählt. `autonom` legt am
Ende nichts an, `ergebnis_bestaetigen` eine Freigabe mit dem Ergebnis. Ein Flow,
der erzeugt, läuft autonom oder mit Freigabe von Anfang an, nie mit stillem
Rückfall; ein Flow, der erkennt, wird bei fehlender oder unsicherer Erkennung zur
Freigabe. Was als erkennend gilt und wie die Rolle „unsicher" meldet, steht in
[FLOWS.md](FLOWS.md#arten-autonom-und-ergebnis-bestätigen-m5-04102026) und im
Kontrakt. **Kontraktfassung bleibt 9:** kein Feld kam dazu, nur die Wirkung. Das
Kit muss nichts nachziehen, kann aber `unsicher` in Erkennungs-Rollen erklären.

**`ausloeser`** nennt, wodurch der Flow startet. `hand` ist der Start in der
App (der Weg über `POST /flows/:name/run`, wie bisher). `zeitplan` trägt fünf
Felder wie in cron (`Minute Stunde Tag Monat Wochentag`, nur Ziffern und `* / , -`)
— geprüft wird nur die Form. `ereignis` trägt den Namen eines Ereignisses der App (klein, mit
Punkt, Unterstrich oder Bindestrich). Derselbe Auslöser darf nicht zweimal
stehen. **`zeitplan` wirkt seit dem 04.10.2026:** das Gerät startet den Flow im
**Livestand** zur genannten Zeit, in der Zeitzone des Geräts, genau einmal je
Termin, ohne Argumente und ohne Einreicher (der Lauf trägt den Auslöser
`zeitplan`). Läuft schon ein Lauf desselben Flows, entfällt der Termin; ein
Termin, den das Gerät verpasst hat (aus), wird höchstens einmal nachgeholt, wenn
er höchstens eine Stunde zurückliegt, sonst übersprungen. Der Admin pausiert den
Zeitplan je Flow auf der Seite der App. Die Regeln im Einzelnen:
[FLOWS.md](FLOWS.md#zeitplaner-flows-nach-uhrzeit-m5-04102026). Das Gerät **liest**
den Ausdruck beim Einspielen und weist einen ab, den es nicht lesen kann
(`61 * * * *`: Minute 0 bis 59). **Kontraktfassung bleibt 12:** das Feld gab es
seit Fassung 8, es kam nur die Wirkung (und die strengere Prüfung des Bereichs)
dazu; das Kit muss nichts nachziehen, kann aber den Bereich der fünf Felder vor
dem Einspielen prüfen. Ein Flow mit einem Pflichtargument ohne Vorgabe läuft
nicht nach Zeitplan. **`ereignis` wirkt seit Kontrakt 13** (unten,
[Ereignisse und Routen](#ereignisse-und-routen-von-apps-kontrakt-13-m5-04102026)).

**`stufen`** sind die benannten Freigaben („Prüfung“, „Leitung“): je Stufe
`name` (Kennung, wie ein Schrittname), optional `bezeichnung` (was der Mensch
liest) und `frist_minuten` (Vorgabe des Geräts: 7 Tage). **Der Flow nennt keine
Person**: die Standardperson je App und Stufe setzt der Admin in der
Verwaltung, und jede neue Freigabe der Stufe liegt zuerst bei ihr (ohne sie bei
allen mit Zugang). Nennt ein
`freigabe_anfordern`-Schritt in `parameter.stufe` eine Stufe, muss der Flow sie
unter `stufen` führen, sonst läge die Freigabe später bei niemandem.

**`faehigkeiten`** sagt, was der Schritt vom Modell braucht; der Admin darf nur
auf installierte Modelle umstellen, die **alle** genannten Fähigkeiten erfüllen.
`false` und fehlen sind dasselbe. Nur bei `typ: subagent`: ein Werkzeug-Schritt
ruft kein Modell, und ein Paket mit `faehigkeiten` daran wird abgewiesen. Das
Modell selbst steht weiter in `modell:` (Schritt oder Flow), Prompts ändert der
Admin nicht.

**`aenderungstext`** reist als Textfeld neben dem Paket, nicht im Manifest: er
gehört zu einem Ausrollen, nicht zu einer Version, dieselbe Version kann zweimal
in den Test gehen. Ein leeres oder zu langes Feld ist `400`. Ein Ausrollen
ohne Text löscht den Text der vorigen Fassung am Teststand: er gehörte zu ihr.

```bash
curl -H "x-api-key: $ARASUL_SCHLUESSEL" \
  -F "aenderungstext=Belege lassen sich jetzt drucken." \
  -F "paket=@paket.tgz" https://arasul.local/api/v1/external/apps
```

Der Kontrakt trägt dazu `app_json.schema`, `flow_frontmatter.schema` (mit den
Feldern am Flow und am Schritt) und je einen Satz in `app_json.regeln`,
`flow_frontmatter.regeln` und `paket.regeln`. Die Flow-API (`/api/flows`) nimmt
`arten`, `ausloeser` und `stufen` ebenfalls an.

## Der Kontrakt: woran ein Kit merkt, dass es nicht passt

```bash
curl -H "x-api-key: $ARASUL_SCHLUESSEL" https://arasul.local/api/v1/external/contract
```

`GET /api/v1/external/contract` ist die **einzige** Quelle, gegen die ein Kit
seine Vorlage prüft. Er gibt aus:

| Feld               | Was darin steht                                                            |
| ------------------ | -------------------------------------------------------------------------- |
| `kontrakt`         | Die Kontraktversion — die Zahl, an der ein Kit merkt, dass es nicht passt  |
| `arasul`           | Die Systemversion des Geräts (sagt nichts über den Vertrag)                |
| `app_json`         | `app.json` als JSON-Schema, plus die Regeln, die kein Schema trägt         |
| `flow_frontmatter` | Der YAML-Kopf einer Flow-Datei als JSON-Schema                             |
| `koepfe`           | `X-Arasul-User`, `X-Arasul-Role` und die möglichen Rollen                  |
| `umgebung`         | Was das Gerät dem Container einer App mitgibt                              |
| `paket`            | Format, Packbefehl, Grenzen, Regeln                                        |
| `apps`             | Die Pfade unter `/apps/<id>/` und die Namen, die der Plattform gehören     |
| `schluessel`       | Kopfzeile, Präfix, alle Bereiche und die Vorgabe                           |
| `ki`               | Womit das Gerät rechnet: lokal, extern oder gar nicht, Text und Bild (J68) |
| `daten`            | Was eine App dauerhaft behält und was nicht (J35)                          |
| `freigaben`        | Einreicher und Entscheider am Start eines Laufs (J35)                      |
| `protokoll`        | Welche Modellaufrufe im Protokoll stehen und wie der Mensch genannt wird   |
| `auslesen`         | Anfrage, Antwort und Fehlschlag von `document/extract-structured` (J35)    |
| `bilder`           | Wie ein Bild über `llm/chat` an ein Bildmodell geht (J35)                  |
| `endpunkte`        | Verb, Pfad, Pfad **relativ zur Basis** und der Bereich, den jeder verlangt |

**`app_json.regeln` ist kein Beiwerk.** Zod übergeht seine `.refine`-Regeln
beim Erzeugen des JSON-Schemas still, und im Manifest sind gerade das die
interessanten: „mindestens eines von Frontend und Backend", „mit Backend braucht
es einen Port", „die Kennung `test` ist vergeben". Ein Kit, das nur gegen das
Schema prüft, hielte ein Manifest für gültig, das das Gerät abweist.

Die Kontraktversion zählt hoch, wenn sich etwas ändert, worauf ein Kit sich
verlassen hat — nicht, wenn eine Beschreibung präziser wird. Ein Test hält
einen Fingerabdruck des Kontraktes fest
(`apps/dashboard-backend/__tests__/unit/appKontrakt.test.js`) und fällt um,
sobald sich etwas ändert, ohne dass die Zahl mitgeht.

**Fassung 4 (Phase H6):** das Manifest kennt `marken`, die Fassung des
Designsystems, auf der die App steht (`"marken": "3.1.0"`). Freiwillig — jede
App, die vor H6 gebaut wurde, hat sie nicht —, aber `.strict()` hat das Feld
bis hierher abgewiesen, und ein Kit, das gegen Fassung 3 prüft, täte es auch.
Woher ein Partner die richtige Zahl bekommt: aus dem **Paket**, das das
Auslieferungsartefakt trägt (`packages/marken/marken.json`, siehe
[AUSLIEFERUNG.md](../ops/AUSLIEFERUNG.md)). Das Gerät meldet in der
App-Verwaltung einen Stand, der auf einer älteren Fassung steht als die Shell.

**Fassung 5 (Phase H7):** drei Änderungen, alle an dem, was das Gerät einer App
mitgibt.

`umgebung` **nennt die Namen in ihrer Rolle**:

```json
"umgebung": {
  "basis": "ARASUL_API_URL",
  "schluessel": "ARASUL_API_SCHLUESSEL",
  "datenbank": "ARASUL_DB_URL",
  "praefix": "/api/v1/external",
  "basis_enthaelt_praefix": true,
  "was": { "ARASUL_API_URL": "…", "ARASUL_API_SCHLUESSEL": "…", "ARASUL_DB_URL": "…" }
}
```

Bis Fassung 4 stand der Name im **Schlüssel** einer Abbildung und die Erklärung
im Wert. Das Ara-Kit liest `umgebung.basis` und `umgebung.schluessel`, fand dort
nichts, und seine Vorlage ließ Adresse und Schlüssel `null` — die App rief gar
nicht erst an, und das Ergebnis sah aus wie ein Gerät ohne Arasul. Kontrakt und
Wirklichkeit stimmten dabei überein (`docker inspect` zeigt genau diese zwei
Namen); es war allein die Form, über die sich Kit und Produkt nicht einig
waren.

**`endpunkte[].relativ`**: `ARASUL_API_URL` endet auf `/api/v1/external`, und
`endpunkte[].pfad` fängt damit an. Wer beides aneinanderhängt — und das ist das
Naheliegende —, ruft `/api/v1/external/api/v1/external/flows/freigabe/run` und
bekommt einen `404`. Beide Angaben stimmten, der Kontrakt sagte nur nicht, dass
es dasselbe Stück ist. **An die Adresse gehört `relativ`, nicht `pfad`.**

**`umgebung.datenbank`**: eine App mit `backend` bekommt je Stand eine eigene
Datenbank im PostgreSQL der Plattform. Sie steht im Manifest nicht — das Gerät
legt sie an, nennt ihre Adresse und wirft sie mit der App wieder weg. Siehe
[APPS.md](APPS.md#die-datenbank-einer-app-phase-h7).

**`daten` und `freigaben` (J35, 25.09.2026), Fassung bleibt 6:** `daten` sagt,
was eine App dauerhaft behält (die Datenbank, je Stand) und was nicht (das
Dateisystem des Containers, anonyme Volumes) und wie die Daten einer App aus
der Sicherung zurückkommen. `freigaben` nennt die zwei freiwilligen Felder am
Start eines Laufs — `einreicher` und `freigabe` — als Schema und als Sätze.
Beides ist additiv: ein Kit, das die Abschnitte nicht liest, startet Läufe wie
bisher. Eine 7 hätte jedes Kit bis 6 angehalten, ohne dass es etwas falsch
machte.

**`protokoll` (J35, 26.09.2026), Fassung bleibt 6:** jeder Modellaufruf über
die Schnittstelle — auch `document/extract-structured`, das kein Flow ist —
steht im Protokoll des Geräts, mit App, Stand, Mensch, Modell und Dauer, ohne
Inhalt. Der Abschnitt nennt die Wege und wie eine App den Menschen nennt: die
Kopfzeile `X-Arasul-User` aus der Forward-Auth unverändert weiterreichen (oder
`einreicher`, an `/v1` `user`). Nennt sie niemanden, steht der Aufruf ohne
Menschen da. Additiv, darum keine 7.

**`auslesen` und `bilder` (J35, 26.09.2026), Fassung bleibt 6:** das Kit hat
die Antwort von `document/extract-structured` bis hierher geraten und am
25.09.2026 als offene Stelle gemeldet. `auslesen.anfrage`, `auslesen.antwort`
und `auslesen.fehlschlag` sind JSON-Schemas aus denselben Zod-Schemas, gegen
die der Test die echte Antwort der Route prüft; die Sätze in
`auslesen.regeln` sagen, was ein Schema nicht sagt — vor allem, dass `data` ein
Objekt oder `null` ist und **nicht** gegen das mitgeschickte `schema` geprüft
wird. `bilder` sagt, wie eine App ein Foto **selbst** an ein Modell gibt:
`images` an `llm/chat`, Base64, PNG oder JPEG; ohne `model` nimmt das Gerät
seine Bildvorgabe, ein Textmodell weist es mit `400` ab. Das Auslesen bleibt
dabei der Weg über die Texterkennung. Die Bildvorgabe ist gemessen: an fünf
erfundenen Belegfotos las `gemma4:e4b` 90 von 90 Feldern, `llava-phi3` (bis
zum 26.09.2026 die Vorgabe) 1 von 90, die Texterkennung 16 von 30 (siehe
API-Referenz); wer sich nicht darauf verlassen will, nennt `model` und misst.
Additiv, darum keine 7.

**Fassung 6 (Brücke, 21.09.2026):** das Manifest kennt **`agent`** — die Liste
der Routen, die eine App einem Agenten anbietet. Freiwillig wie `marken`, und
die Zahl geht aus demselben Grund mit: `.strict()` hat das Feld bis hierher
abgewiesen, und genau das ist am 21.09.2026 am Orin passiert, als die Werkstatt
es in `apps/belege/app.json` schrieb.

```json
"agent": [
  {
    "method": "GET",
    "path": "lage",
    "purpose": "Sagt, in welchem Zustand die App ist.",
    "params": [],
    "writes": false
  },
  {
    "method": "POST",
    "path": "vorgaenge",
    "purpose": "Einen Vorgang einreichen und damit den Flow freigabe starten.",
    "params": [
      { "name": "titel", "type": "string", "required": true },
      { "name": "text", "type": "string", "required": false }
    ],
    "writes": true
  }
]
```

| Feld      | Bedeutung                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `method`  | `GET`, `POST`, `PUT`, `PATCH` oder `DELETE`                                                                                                                                    |
| `path`    | **relativ** zur Schnittstelle der App (`/apps/<id>/api/`): ohne Anfrage, ohne `..`, höchstens 200 Zeichen. Ein führender `/` wird abgeschnitten, nicht abgewiesen              |
| `purpose` | Ein Satz in **einer** Zeile, höchstens 200 Zeichen                                                                                                                             |
| `params`  | Eine Liste, **leer** wenn die Route keine nimmt (nicht weggelassen). Je Eintrag `name` (einfache Kennung), `type` aus `string`, `number`, `integer`, `boolean`, und `required` |
| `writes`  | Ändert die Route etwas? `PUT`, `PATCH` und `DELETE` **müssen** `true` tragen                                                                                                   |

Keine Route zweimal (`method` und `path` zusammen), kein Parametername zweimal
je Route, kein unbekanntes Feld. Die Regeln, die das JSON-Schema nicht trägt,
stehen als Satz in `app_json.regeln` — genau dafür gibt es diese Liste.

**Warum `writes` scharf ist:** was in `agent` nicht steht, ruft das CLI der
Brücke gar nicht erst auf, und für eine Route mit `writes: true` verlangt es
ein ausdrückliches `--write`. Daran hängt die Rückfrage an den Menschen. Eine
ändernde Route, die sich als lesend ausgibt, hebt genau diese Rückfrage auf.

**Ausgeliefert wird das Feld von der APP**, unter `GET agent` an ihrer eigenen
Schnittstelle, samt `id`, `name` und Version — durch dieselbe Forward-Auth wie
alles andere. Das Gerät hält **keine zweite Kopie** bereit: eine App, die ihre
Wege ändert und ihr Manifest nachzieht, sähe sonst zwei verschiedene
Beschreibungen ihrer selbst, je nachdem, wen man fragt.

**Folge für das Kit:** `KIT_CONTRACT_VERSIONS` in
`.ara/tools/lib/contract.mjs` endete am 21.09.2026 bei 5, und das Kit hält mit
Rückgabe 1 an, sobald ein Gerät höher steht — bei **jeder** App, nicht nur bei
einer mit `agent`. Das ist die eingebaute Ordnung („erst das Kit, dann dieses
Gerät") und kein Versehen; sie kostet aber einen Zug im Kit, bevor wieder etwas
auf ein Gerät mit dieser Fassung kommt.

**Fassung 7 (J38, 02.10.2026):** Apps laufen im Netz `arasul-apps` **ohne
Internet**, und das Manifest kennt **`verbindungen`**: die Hostnamen, zu denen
eine App von sich aus verbinden will (freiwillig, nur Namen, siehe
[APPS.md](APPS.md#das-netz-der-apps-j38-02102026)). Der Kontrakt trägt dazu den
Abschnitt `netz` (`GET /api/v1/external/contract`). Die Zahl geht mit, weil
sich hier ändert, was eine App **erlebt**: eine App, die beim Start eine Adresse
im Internet ruft (Schriftart, Webdienst, Paketmanager), läuft ab dem Update
nicht mehr. Abhängigkeiten gehören ins Image.

**Folge für das Kit:** `KIT_CONTRACT_VERSIONS` in
`.ara/tools/lib/contract.mjs` muss auf **7** gehoben werden (sie endete bei 5,
siehe oben), und das Kit sollte `verbindungen` im Manifest kennen und Aufrufe
ins Internet melden, bevor ein Gerät mit dieser Fassung dazukommt.

**Seit der zweiten Karte zu J38 ist `verbindungen` die Freigabe:** der
Ausgangs-Proxy des Geräts lässt für die App genau diese Namen durch
(`HTTPS_PROXY` steht in ihrer Umgebung, Details in
[APPS.md](APPS.md#der-ausgangs-proxy-j38-02102026)). Die Fassung bleibt 7.

## Was schiefgehen kann

| Antwort | Bedeutung                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `401`   | Kein oder kein gültiger Schlüssel                                                                                                                                                                                                                                                                                                                                                                                                  |
| `403`   | Der Schlüssel hat `app:deploy` nicht                                                                                                                                                                                                                                                                                                                                                                                               |
| `400`   | Das Paket geht nicht durch: kein `app.json` im Wurzelverzeichnis, ein Symlink darin, ein Feld, das es nicht gibt, der App-Standard ist nicht erfüllt (`details.standard`), ein fehlender Bauplan — oder der Bau am Gerät ist gescheitert (die letzten Zeilen der Bauausgabe stehen in `details`)                                                                                                                                   |
| `409`   | Diese Version ist gerade live; oder: es gibt keinen Teststand zum Schalten, keine vorige Version zum Zurückschalten, oder das **Lizenzkontingent ist voll** (seit dem 30.08.2026 zählen Test- und Livestand zusammen: jede eingespielte App belegt einen Platz, eine neue Version einer bekannten App geht immer durch). Die Meldung nennt die Zahl und die Apps, `details` trägt sie als `grenze`, `belegt`, `apps`, `abgewiesen` |
| `413`   | Das Archiv ist größer als 200 MB                                                                                                                                                                                                                                                                                                                                                                                                   |
| `429`   | Zu viele Uploads in kurzer Zeit                                                                                                                                                                                                                                                                                                                                                                                                    |

## Gemessen wird das mit

```bash
bash scripts/test/deploy-abnahme.sh
```

Es geht den ganzen Weg über die externe API — Kontrakt, Deploy, Schalten,
Zurückschalten, Rückfrage, Entfernen — und räumt am Ende alles weg, was es
angelegt hat. Ohne `ARASUL_KIT_SCHLUESSEL` meldet es sich einmal als
Administrator an, legt sich einen Wegwerf-Schlüssel an und widerruft ihn.

Die **Lizenzgrenze** misst `scripts/test/lizenz-abnahme.sh` daneben: sie fragt
das Gerät, wie viele Apps seine Lizenz trägt (`GET /api/license/info`), zählt
die, die dastehen, und schickt danach Wegwerf-Pakete gegen die Grenze — von
unten (eines geht durch) und von oben (das nächste bekommt 409). Die Zahl steht
in keiner Zeile des Skripts; eine Abnahme, die „3" erwartet, misst ihre eigene
Erinnerung. Auch sie räumt hinter sich auf.
