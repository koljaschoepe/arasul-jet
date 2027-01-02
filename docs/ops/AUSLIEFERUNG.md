# Auslieferung

> Wie ein Stand dieses Repos auf ein Gerät beim Kunden kommt — und wie der
> nächste auf dasselbe Gerät.
> Stand: 29.08.2026 (Phase C10 des Umbaus vom 26.08.2026; Tag-Prüfung 28.08.,
> Aktualisierung 29.08.).

Ein Satz vorweg: **das Artefakt ist der Bauplan, nicht das Gebäude.** Es
enthält den Quellstand, keine Docker-Images. Für x86-Server liegen die Images
fertig daneben am Release, und das Artefakt nennt sie mit Digest
([Fertige Images](#fertige-images-j70)). Ein Jetson baut selbst, beim ersten
Start: seine Images laufen auf ARM64, die der KI mit CUDA.

## Der Weg in drei Schritten

```
Tag `v1.2.0` im Jet-Repo
   └─ .github/workflows/release.yml
        └─ scripts/deploy/artefakt-bauen.sh
             └─ arasul-1.2.0.tar.gz  (+ .sha256, + arasul-image-*.tgz)
                  └─ GitHub-Release am öffentlichen Jet-Repo
                       └─ /api/download der Website nimmt das neueste
                            └─ curl …/api/install | sh -s -- --token=…
                                 └─ install.sh im Artefakt
                                      └─ ./arasul bootstrap
```

## Was ein Tag durchlaufen muss, bevor er ein Release wird

`release.yml` prüft den Tag, **bevor** es baut
(`scripts/deploy/tag-pruefen.sh`). Drei Regeln:

| Regel                                         | Warum                                                                       |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| Der Tag-Commit ist Vorfahre von `origin/main` | Ein Tag auf einem nie gemergten Zweig liefert ungeprüften Code aus.         |
| Er ist Nachfahre des vorigen Tags             | Sonst nimmt die höhere Nummer zurück, was die niedrigere schon hatte.       |
| Er ist die **Spitze** von `origin/main`       | Sonst fährt der Kunde mit einem Stand los, der im Repo längst überholt ist. |

Die dritte Regel hat es gebraucht. Am 28.08.2026 installierte das Ara-Kit
v0.3.0 auf den Orin, und was ankam, war der Stand vom Vormittag: Phase D4, wo
das Produkt bei D7 plus den G1-Reparaturen stand. **Kein Tag war falsch
gesetzt** — v0.1.0, v0.2.0 und v0.3.0 laufen sauber vorwärts, jeder ist
Vorfahre von `main`, jeder liegt hinter seinem Vorgänger. Der Fehler war eine
Unterlassung: zwischen v0.3.0 (11:45) und `main` (22:25) lagen zehn Merges und
223 geänderte Dateien, und getaggt hat sie niemand. Das Kit holte das Neueste,
was es gab. Am Gerät fehlten dann `features/modelle/` (D5), `packages/marken/`
(D7), `optionalAuth` am `/logout` (D6) und `is_task_default` im
`modelService` — die Oberflächen-Reihe kam auf 42 von 70.

Dass niemand es merkte, lag auch an der Betreffzeile: `cb087fce` heißt „Phase
C10", ist aber ein C10-Nachzügler, der erst **nach** D3 und D4 gemergt wurde.
Wer die Tag-Liste las, sah eine Nummer, die rückwärts zu laufen schien, und
suchte den Fehler an der falschen Stelle. Deshalb misst die Sperre an der
Vorgeschichte und nie am Text.

**Ein Nachtrag auf einen älteren Punkt bleibt erlaubt**, aber nicht aus
Versehen. Dafür braucht es einen _annotierten_ Tag mit einer Zeile
`Nachtrag: <Grund>`:

```bash
git tag -a v0.3.1 cb087fce -m "Nachtrag: Sicherheitsfix fuer Geraete auf 0.3.x"
git push origin v0.3.1
```

Der Grund hängt damit für immer am Tag-Objekt und nicht in einem
Lauf-Protokoll, das nach dreißig Tagen weg ist.

### Eine Fassung freigeben

1. Notizen schreiben: `docs/releases/<Fassung>.md`, für den Menschen, der das
   Gerät betreibt. `release.yml` nimmt sie als Text des Releases; fehlt die
   Datei, steht dort nur die Anleitung zum Installieren.
2. Den PR mergen und auf ein grünes `main` warten (CI **und** Deploy).
3. Die Spitze von `main` taggen und schieben, sonst nichts:

   ```bash
   git fetch origin && git tag -a v<Fassung> origin/main -m "Arasul <Fassung>"
   git push origin v<Fassung>
   ```

4. Den Lauf „Release“ abwarten, dann nachrechnen: `gh release view v<Fassung>`
   nennt `.tar.gz` und `.sha256`, und `/api/download?token=…&pruefen=1` nennt
   nach höchstens zehn Minuten dieselbe Fassung.
5. Mit dem nächsten PR `VON` und `VON_SHA256` in
   `scripts/test/aktualisierung-von-release.sh` auf die neue Fassung heben: die
   CI misst dort die Aktualisierung von dem Paket, das bei den Kunden steht.

### Die Sperre prüft den Tag. Sie kann nicht prüfen, was danach kommt.

Am 28.08.2026 um 21:25 ging v0.4.0 auf die damalige Spitze von `main`, und
alle drei Regeln standen grün. Eine Stunde später wurde PR #737 (Phase G2)
gemergt, und darin lag eine Reparatur, die einen Kunden trifft: in Traefik
begrenzte `rate-limit-auth` das **ganze** Präfix `/api/auth` auf 30 Anfragen
je Minute und je IP. Eine Seitenladung kostet zwei davon (`session` und
`needs-setup`), hinter einer NAT-Adresse teilt sich ein Büro eine IP — nach
etwa fünf Seiten kam 429, ohne eine einzige `RateLimit-*`-Kopfzeile, die es
erklärt hätte.

Das war kein Fehler am Tag. Ein Tag ist eine Momentaufnahme, und `main` läuft
danach weiter; die Sperre misst gegen `origin/main` **zum Zeitpunkt des
Baus**, und zu diesem Zeitpunkt war v0.4.0 richtig. Es gibt keine dritte Regel,
die das auffangen könnte, ohne jeden Merge zu einem Release zu machen.

Was bleibt, ist eine Frage nach dem Merge und keine Prüfung davor: **trägt die
Nummer, die gerade im Netz steht, diese Reparatur schon?** Lautet die Antwort
nein und spürt ein Kunde den Fehler, ist die Antwort eine neue Nummer auf die
neue Spitze — so ist v0.5.0 entstanden (Auftrag `release-v050`, Nachweis am
ausgepackten Artefakt in
[`docs/plans/audits/2026-08-29-messung-release-v050.md`](../plans/audits/2026-08-29-messung-release-v050.md)).

## Das Artefakt

| Was            | Wert                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------- |
| Dateiname      | `arasul-<Fassung>.tar.gz`                                                                |
| Verzeichnis    | ein einziges, `arasul-<Fassung>/`                                                        |
| Einstiegspunkt | `install.sh` im Wurzelverzeichnis                                                        |
| Beschreibung   | `arasul-release.json` im Wurzelverzeichnis                                               |
| Prüfsumme      | `arasul-<Fassung>.tar.gz.sha256` als zweite Datei am Release                             |
| Gebaut von     | `scripts/deploy/artefakt-bauen.sh` (aus `git archive`, nicht aus dem Arbeitsverzeichnis) |

`arasul-release.json`:

```json
{
  "fassung": "1.2.0",
  "commit": "a1b2c3d",
  "gebaut": "2026-08-27T20:15:00Z",
  "einstiegspunkt": "install.sh",
  "repo": "koljaschoepe/arasul-jet"
}
```

`repo` nennt, wo das Release liegt: das Repo, in dem `release.yml` läuft
(`GITHUB_REPOSITORY`). Bis J35 stand dort fest `Arasul-GmbH/arasul-jet`, und
unter dieser Adresse lieferte `releases/download` 404 — die Releases liegen
unter `koljaschoepe/arasul-jet`. Gelesen wird das Feld weder vom Kit (es
installiert aus seinem Spiegel) noch von einem Skript dieses Repos; es ist eine
Auskunft für den Menschen, und die soll stimmen.

**Der Einstiegspunkt nennt sich selbst.** Das Ara-Kit (`lib/install.mjs`) und
`/api/install` der Website lesen `einstiegspunkt` aus dieser Datei und rufen
genau diese Datei im ausgepackten Verzeichnis auf. Sie raten nicht, und der
Name lässt sich ändern, ohne dass zwei fremde Repos gleichzeitig angefasst
werden müssen.

Was nicht im Artefakt liegt: `.git`, `.github`, `.claude`, `.husky`, `tests/`,
`docs/plans`, `docs/archive`, alles Unversionierte. `docs/` selbst liegt drin,
weil `install.sh` und der Bootstrap am Ende auf
[NETZNAME_UND_ZERTIFIKAT.md](NETZNAME_UND_ZERTIFIKAT.md) verweisen und das
Admin-Handbuch auf das Gerät gehört, auf dem es gebraucht wird. Ein Verweis ins
Leere wäre schlimmer als kein Verweis.

**Das Artefakt trägt den öffentlichen Lizenzschlüssel** (Auftrag J32,
17.09.2026): `config/public_license_key.pem` liegt im Repo, also in jedem
Artefakt und in jedem Deploy, und `compose/compose.app.yaml` reicht ihn nur
lesbar nach `/arasul/config/public_license_key.pem` in das Backend. Ohne ihn
prüft das Gerät keine Lizenz und bleibt `community`; den Grace-Mode, der an
seiner Stelle `professional` vergab, gibt es nicht mehr. Der Schlüssel ist
Programm, nicht Zustand: eine Aktualisierung bringt ihn mit, der Werksreset
lässt ihn liegen. Die private Hälfte liegt nirgends in diesem Repo und auf
keinem Gerät.

**Die Lizenzdatei ist Zustand** (J32, 23.09.2026): sie liegt in
`data/lizenz/license.key`, eingehängt nach `/arasul/lizenz/`. Bis dahin lag sie
im Dateisystem des Containers und war mit dem nächsten Deploy weg. Unter
`data/` zieht sie mit einer Aktualisierung um, und der Werksreset löscht sie
mit dem Rest des Kunden. Der **Fingerabdruck**, an den eine Lizenz gebunden
ist, kommt aus der machine-id des Hosts (`/etc/machine-id`, nur lesbar nach
`/arasul/host/machine-id`), nicht aus dem Container — dessen MAC ist nach jedem
Deploy eine andere. Er ändert sich mit einer Neuinstallation des
Betriebssystems, nicht mit einem Update von Arasul.

### Fertige Images (J70)

Der Release-Lauf baut die sieben eigenen Images für **amd64**
(`scripts/deploy/images-bauen.sh`, mit dem Compose des Produkts) und hängt je
Dienst eine Datei an das Release: `arasul-image-<Dienst>-<Fassung>-amd64.tgz`.
Im Artefakt liegt dazu `arasul-images.txt`:

```
fassung 1.2.0
image amd64 <Dienst> <Bytes> <SHA-256 der Datei> <Digest Konfiguration> <Digest Manifest> <Datei>
quelle https://github.com/<Repo>/releases/download/v1.2.0
```

Zwei Digests, weil Docker je nach Speicherart den einen oder den anderen als
Kennung eines Images nennt.

**Was das Gerät tut** (`scripts/lib/fertige-images.sh`, gerufen vom Bootstrap,
also bei Installation, Update und Rückweg): Datei holen, Prüfsumme prüfen,
laden, Digest prüfen, erst dann unter dem Namen ablegen, den Compose startet.
**Was sich nicht laden lässt, baut es wie bisher**, je Dienst einzeln; nach zwei
vergeblichen Versuchen hintereinander fragt es nicht weiter. Jedes geladene
Image behält daneben den Namen seiner Fassung. Der Rückweg findet die Images der
vorigen Fassung deshalb am Gerät und lädt nichts; was damals am Gerät gebaut
wurde, trägt diesen Namen nicht und wird geladen oder gebaut. Nach jeder
gelungenen Installation räumt der Bootstrap auf: diese und die vorige Fassung
behalten ihre Images.

**Gebaut wird weiterhin:**

- auf ARM64 (Jetson, DGX Spark), dafür gibt es keine fertigen Images;
- die KI-Dienste `llm-service` und `embedding-service`, auf jedem Gerät;
- das Terminal, wenn es jemand einschaltet;
- in einem Git-Verzeichnis, dort kann der Quellstand ein anderer sein;
- mit `ARASUL_SELBST_BAUEN=ja ./install.sh`, etwa nach einer Änderung an den
  Quellen. Die Wahl gilt für diesen Ordner, `nein` nimmt sie zurück.

**Warum Dateien am Release und keine Registry:** sie liegen dort, wo das
Artefakt liegt, kosten nichts und brauchen am Gerät keine Anmeldung. Die Adresse
steht im Artefakt (`artefakt-bauen.sh --images-quelle`); zieht der Download um,
ziehen die Images mit, ohne dass sich am Gerät etwas ändert. Zugangsdaten gehören
nie in die Liste. Ohne Internet: die Dateien in einen Ordner legen und
`ARASUL_IMAGES_QUELLE=/pfad ./install.sh` (Postgres, Traefik und der Docker-Proxy
kommen weiter von Docker Hub).

**Der Name endet auf `.tgz` und nie auf `.tar.gz`.** Website und Ara-Kit nehmen am
Release die erste Datei auf `.tar.gz`; das muss das Artefakt bleiben. Der
Release-Lauf prüft das.

**Gemessen in der CI am 01.01.2027**, zu laden sind 830 MB je Fassung:

| Schritt                                        | Dauer       | Danach mehr belegt | Höchster Stand |
| ---------------------------------------------- | ----------- | ------------------ | -------------- |
| Installation, 2 Kerne und 4 GB, Images gebaut  | 304 s       | 5,6 GB             |                |
| Installation, 2 Kerne und 4 GB, Images geladen | 112 s       | 4,4 GB             |                |
| Update auf 4 Kernen, Images geladen            | 75 bis 95 s | 0,04 GB            | 1,0 GB         |
| Rückweg auf 4 Kernen, Images liegen am Gerät   | 65 bis 69 s | 0,02 GB            | 0,02 GB        |

Die Images kamen dabei über das lokale Netz. Über eine Leitung mit 100 Mbit/s
kommt gut eine Minute dazu. Ein Bau lädt ebenfalls, nämlich Grundabbilder und
Pakete.

### Das Artefakt trägt das Designsystem (Phase H6)

Es ist der **Träger** der Bibliothek an alle, die Apps für dieses Gerät bauen.
Das Ara-Kit packt das Artefakt nach `.ara/mirror/` aus und spiegelt
`packages/marken/src/` in seine App-Vorlage; jede App, die daraus entsteht,
trägt dieselbe Kopie. Der Ordner liegt ohnehin im Artefakt — die Shell wird am
Gerät daraus gebaut. Was fehlte, war die Auskunft, **was davon das Paket ist**:

```
packages/marken/
  marken.json        Fassung, Abhängigkeiten, jede Datei mit ihrem sha256
  src/               die Quelle: Tokens, Primitive, Muster, Bausteine
  browser/marken.js  das Bündel für eine App ohne Bau
  EINBAU.md          wie man es in ein Projekt einbaut
```

`marken.json` schreibt `scripts/deploy/marken-paket.py` beim Bau des Artefakts.
Es **kopiert die Bibliothek nicht** — zwei Kopien derselben Quelle in einem
Artefakt wären genau die zweite Wahrheit, gegen die diese Bibliothek gebaut
ist. **Das Paket ist, was `marken.json` nennt**; was er nicht nennt
(`__tests__/`, `browser.ts`, `vite.config.mjs`), gehört nicht dazu.

Die Abhängigkeiten sind nicht abgeschrieben, sondern **gelesen**: jeder Import
aus `src/`, der kein relativer Pfad ist, muss in der `package.json` der Shell
stehen, und von dort kommt die Versionsangabe. Eine neue Abhängigkeit der
Bibliothek steht damit ohne Zutun im Paket; eine, die niemand installieren
kann, bringt den Bau zum Stehen.

Zwei Messungen halten das:

| Wo                    | Was                                                                                                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI-Job `Installation` | `marken-paket.py --pruefen` am **ausgepackten** Artefakt, jede Datei an ihrem Hash                                                                                                  |
| CI-Job `Guards`       | `scripts/test/marken-paket-abnahme.sh`: ein frisches Vite-Projekt außerhalb des Repos nimmt das Paket, holt die genannten Abhängigkeiten und baut (`tsc --noEmit` und `vite build`) |

Das zweite ist die eigentliche Frage. In diesem Repo baut die Bibliothek immer
— hier steht die Shell daneben, mit ihrem Alias, ihrer `package.json`, ihrem
`index.css` und ihrem `node_modules`. Ein Paket, das nur in seinem eigenen Repo
baut, ist keins.

Eine App am Gerät **sagt selbst**, auf welcher Fassung sie steht
(`app.json`, Feld `marken`), und die App-Verwaltung meldet eine, die älter ist
als die Shell — siehe [APPS.md](../features/APPS.md).

### Die Lizenzliste (J82)

Im Artefakt liegt `docs/DRITTLIZENZEN.md`: jedes Paket jedes Abbilds mit seiner
Lizenz. Die Anlage „Drittlizenzen“ auf der Website ist die Kurzform davon.

| Datei                                | Was darin steht                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `config/lizenzen/drittlizenzen.json` | Die Erhebung: je Abbild jedes Paket mit Fassung und Lizenz. Erzeugt.                                   |
| `docs/DRITTLIZENZEN.md`              | Dieselbe Liste zum Lesen. Erzeugt.                                                                     |
| `config/lizenzen/zuordnung.json`     | Von Hand: Lizenzen, die ein Paket nicht lesbar nennt, mit Beleg; Programme ohne Paket; offene Befunde. |

Die CI misst jedes gebaute und jedes fremde Abbild mit
`scripts/test/lizenzen-abbild.sh` und wird rot bei AGPL, SSPL und verwandten
Lizenzen, bei einer unbekannten Lizenz und bei einem Paket, das in der Liste
fehlt. Der Release-Lauf prüft die Abbilder ein zweites Mal, bevor er sie anhängt.

**Rot, und jetzt?**

- **„fehlt in …“**: Ein Paket ist dazugekommen. Die Paketliste hängt als
  `paketliste-<abbild>` am CI-Lauf. Herunterladen und aufnehmen:
  `python3 scripts/test/lizenzen.py --erheben <abbild> <abbild>.json`. Läuft ein
  Abbild auf zwei Architekturen, beide Dateien in einem Aufruf nennen.
- **„unbekannt“**: Die Lizenz an der Quelle nachsehen und mit Beleg in
  `zuordnung.json` eintragen, dann neu erheben.
- **„abgelehnt“**: Das Bauteil ersetzen. Ein Eintrag unter `befunde` ist eine
  Entscheidung des Inhabers; jeder CI-Lauf nennt ihn als Warnung, und er steht
  oben in der Liste.

Das Jetson-Abbild des Einbettungsdienstes (20 GB) und das des llm-service baut die
CI nicht. Sie werden am Gerät erhoben, mit demselben Skript; ändert sich ihr
Dockerfile oder ihre `requirements.txt`, wird der Wächter rot, bis das geschehen
ist.

## Die Fassung kommt aus dem Bau

Bis zum 27.08.2026 stand sie in einer Datei `VERSION`, und dort stand
`1.0.0` — seit Monaten unverändert, unabhängig davon, was gerade lief. Phase B7
hat den Rückfall deshalb auf `0.0.0` gesetzt; damit lehnte `validateManifest`
jedes Paket mit einer `min_version` ab, mit der Begründung „Current version
0.0.0 is below minimum required version 1.0.0". Beides sind Sätze über eine
Datei, nicht über ein Gerät.

Jetzt (`scripts/lib/fassung.sh`), in dieser Reihenfolge:

1. `arasul-release.json` im Wurzelverzeichnis — der Weg des Artefakts.
2. Git: ein Tag genau auf `HEAD` ergibt die Tag-Nummer ohne `v`, sonst
   `JJJJMMTT-<sieben Stellen SHA>` — der Weg des Deploys auf den Orin.
3. Nichts. Dann sagt das Gerät „Vorserie" und nimmt keine Aktualisierung an.

Wo die Zahl landet:

| Weg                       | Wer setzt sie                                 | Wohin                                            |
| ------------------------- | --------------------------------------------- | ------------------------------------------------ |
| Installation aus Artefakt | `install.sh`                                  | `SYSTEM_VERSION` in `.env`                       |
| Deploy nach `main`        | `scripts/deploy/deploy-local.sh` (Schritt 1a) | `SYSTEM_VERSION` in `.env`                       |
| Anzeige                   | `utils/version.js`                            | `/api/health`, `/api/system/info`, Einstellungen |

Der Deploy startet danach `dashboard-backend` neu, und nur den. Die Fassung
wechselt bei jedem Deploy (sie trägt den SHA); den ganzen Stapel deswegen
durchzusehen, hätte dieses Repo schon einmal elf Deploys in 66 Minuten
gekostet.

## Das Artefakt aktualisiert

> Gebaut am 29.08.2026 (Auftrag `artefakt-aktualisiert-nicht`, Bezug M2),
> gemessen in der CI bei jedem Zug (`scripts/test/aktualisierung-abnahme.sh`).
> Der Lauf am Orin steht noch aus — er folgt, wenn der Dauerlauf A7 durch ist.

Ein Gerät mit Daten nimmt ein neueres Artefakt an und läuft danach mit
denselben Geheimnissen, derselben Datenbank, denselben Apps und Sicherungen
weiter:

```bash
curl -sSLO https://github.com/…/releases/download/v0.6.0/arasul-0.6.0.tar.gz
sha256sum -c arasul-0.6.0.tar.gz.sha256
tar xzf arasul-0.6.0.tar.gz -C /home/arasul
cd /home/arasul/arasul-0.6.0 && ./install.sh
```

Dieselben vier Zeilen wie bei einer Erstinstallation. Was `install.sh` daraus
macht, entscheidet **das Gerät**, nicht die Hand des Menschen davor.

### Die Wurzel: wo ein Gerät steht, wurde geraten

Ein Gerät hat sein **Programm** und seinen **Zustand** im selben Verzeichnis,
und jedes Artefakt bringt ein neues Verzeichnis mit. Wer nicht weiß, wo der
Zustand liegt, rät — und bis zum 29.08.2026 haben **beide** Wege auf ein Gerät
geraten:

- **Der Kundenweg.** `install.sh` kannte nur sein eigenes Verzeichnis. Fand es
  dort keine `.env`, erzeugte `interactive_setup.sh` bedingungslos neue
  Geheimnisse, während der feste Projektname (`name: arasul-platform`)
  dieselben Volumes übernahm. Am Orin am 28.08.2026 nachgerechnet (sha256,
  gekürzt): `POSTGRES_PASSWORD` alt `4b5ff99ff49e` gegen frisch `7a8ecc928624`,
  `JWT_SECRET` alt `abf318256610` gegen frisch `6f3b8c582d82`. Postgres beachtet
  `POSTGRES_PASSWORD` nur beim ersten Anlegen: **alte Datenbank, neues
  Passwort**, und das Backend kommt an seine eigene Datenbank nicht mehr heran.
  Dazu blieben Geräte-CA, `data/apps`, Flows und Sicherungen im alten Ordner
  liegen — eine halbe Migration, schlimmer als beides Ganze.
- **Der Entwicklungsweg.** `deploy.yml` trug `/home/arasul/arasul/arasul-jet`
  fest im Workflow, der Live-Stapel lief aber aus `/home/arasul/arasul-0.4.0`.
  Seit der Installation durch das Kit fehlten dem Checkout die Geheimnisse,
  `docker compose up` brach ab (Lauf 33221221851), und es kam nichts mehr
  automatisch auf das Gerät — ohne dass sich eine Zeile geändert hätte.

### Die Antwort: das Gerät wird gefragt

`scripts/lib/installation.sh` beantwortet die Frage an **einer** Stelle, und
zwar mit einer Messung statt einer Annahme:

| Quelle                                                   | Was sie sagt                       |
| -------------------------------------------------------- | ---------------------------------- |
| `ARASUL_INSTALLATION`                                    | was ein Mensch von Hand gesagt hat |
| Docker, Etikett `com.docker.compose.project.working_dir` | woraus der Stapel **läuft**        |
| `$HOME/.arasul/installation`                             | was zuletzt installiert wurde      |

Docker vor dem Zeiger: eine Datei sagt, was zuletzt installiert wurde, ein
laufender Container sagt, was läuft. `docker compose ps` ist die Wahrheit, auch
für diese Frage.

### Was `install.sh` dann tut

1. **Es findet die vorhandene Installation** und zieht ihren Zustand hierher
   um. Der Umzug ist ein `rename` und kostet nichts, auch bei Modellen von
   zweistelligen Gigabytes; die Bind-Mounts der laufenden Container hängen am
   Inode, der alte Stapel läuft unbeirrt weiter.
2. **Kopiert wird nicht.** Zwei Kopien desselben Geräts wären genau die
   Zweideutigkeit, gegen die der Weg gebaut ist — danach könnte niemand mehr
   sagen, welche die echte ist. Das alte Verzeichnis bekommt `ABGEGEBEN.txt`,
   und `./arasul` weigert sich dort zu starten.
3. **Die `.env` bleibt, wie sie ist** — bis auf `SYSTEM_VERSION`, `BUILD_HASH`
   und `MDNS_NAME`. Die Geheimnisse werden nicht angefasst.
4. **Die systemd-Unit hängt mit um.** `arasul-platform.service` trägt
   `WorkingDirectory=<Fassungsordner>`; überschrieben wird dieselbe Datei, also
   gibt es die alte danach nicht mehr.
5. **`./arasul bootstrap --aktualisierung`** baut die Images, **während der
   alte Stapel noch läuft** — ein Baufehler nach dem Abschalten ließe das Gerät
   unten. Erst danach `docker compose down --remove-orphans` (ohne `-v`, die
   Volumes bleiben) und der geordnete Start aus dem neuen Verzeichnis.
   Administrator und Kit-Schlüssel bleiben, wie sie sind. Steht in der `.env` noch
   ein lesbares Startpasswort und es gibt schon ein Konto, wird es entfernt.
   Zum Start gehört seit J35 auch, was die `.env` per Profil einschaltet
   (`COMPOSE_PROFILES`, etwa `firmenordner`): am 26.09.2026 nahm das `down`
   bei der Aktualisierung von 0.8.10 auf 0.8.11 am Orin den Firmenordner weg,
   und der Bootstrap legte ihn nicht wieder an. `start_services` fragt jetzt
   Compose, was es kennt und noch nicht läuft.

Warum `down` und nicht `up --force-recreate`: `docker compose up` legt nur neu
an, was sich geändert hat. Beim Wechsel von 0.3.0 auf 0.4.0 lief `docker-proxy`
danach als einziger Container mit dem `working_dir` des **alten** Verzeichnisses
weiter — seine Mounts hatten sich nicht geändert, also sah compose keinen Grund.
Genau dieses Etikett ist inzwischen die Auskunft darüber, wo das Gerät steht.

### Was der Zustand ist

Es ist die Liste des Werksresets, rückwärts gelesen: `factory-reset.sh` löscht
diese Pfade, um aus einem benutzten Gerät ein leeres zu machen, die Übernahme
trägt sie mit, um aus einem neuen Artefakt dasselbe Gerät zu machen.
`scripts/test/zustand.py` hält beide Listen aneinander — fällt ein Pfad aus
einer, ist es beim nächsten Mal Datenverlust auf der anderen Seite.

`.env` · `config/device` · `config/traefik/certs` · `config/ssh` ·
`config/secrets` · `config/.traefik-credentials` · `data` · `logs` · `cache` ·
`updates`

### Wenn es nicht eindeutig ist, hält der Installer an

- **Zustand ohne Zuhause.** Es gibt Volumes dieses Projekts, aber weder hier
  noch anderswo eine passende Installation. Früher lief der Installer hier
  weiter und erzeugte frische Geheimnisse für eine fremde Datenbank; jetzt
  bricht er ab, **bevor** er eine `.env` schreibt, und nennt den Weg:
  `./install.sh --uebernehmen /pfad/zur/alten` oder den Werksreset.
- **Zwei Zuhause.** Hier liegt eine `.env`, und anderswo läuft ein Gerät. Das
  entscheidet ein Mensch. (Ein zweiter Anlauf nach geglückter Übernahme ist
  davon ausgenommen — das alte Verzeichnis trägt dann `ABGEGEBEN.txt`, und das
  ist eine Antwort, keine Zweideutigkeit.)

### Zwei Wege, eine Wurzel — und derselbe Ort

Der Deploy nach `main` fragt seit dem 29.08.2026 dasselbe (`deploy-local.sh`,
Schritt 0) und arbeitet damit im selben Verzeichnis wie das Artefakt. Ein aus
dem Artefakt installiertes Gerät hat kein `.git`; der Deploy legt es an
(`git init`), und `git reset --hard` fasst den Zustand nicht an, weil er
unversioniert ist. Beim ersten Deploy in ein solches Verzeichnis werden **alle**
Dienste gebaut: `PREV..NEW` beantwortet die Frage „was hat sich seit dem letzten
Push geändert", während das Gerät auf dem Stand eines Tags steht, der zwanzig
Merges zurückliegen kann. Dabei fällt `arasul-release.json`, denn der Satz „dieser
Baum kommt aus Artefakt X" stimmt danach nicht mehr — sonst meldete `/api/health`
für immer die Fassung des Artefakts.

**Zusammengelegt sind die beiden Wege nicht, und das mit Absicht.** Ein Deploy je
Merge, der den ganzen Bootstrap führte — Hardwareprüfung, zwölf Images,
Rauchtest —, wäre am Orin ein Tagesgeschäft aus Vollbauten; dieses Repo hatte
schon einmal elf Deploys in 66 Minuten. Der Deploy baut, was sich geändert hat;
das Artefakt richtet ein Gerät ein. Verschiedene Aufgaben, ein Ort.

### Das Gerät aktualisiert sich selbst (J39)

> Gebaut am 02.10.2026 (Auftrag `update-ueber-die-schnittstelle`, Kundenweg
> KW6). Vorher ging das Einspielen einer neuen Fassung nur über SSH: das Kit
> (`upgrade.mjs`) brauchte einen Fernzugriff und `sudo reboot`. Ein Kunde ohne
> beides hatte keinen Weg.

Zwei Eintrittspunkte, ein Dienst (`services/betrieb/fassungsdienst.js`):

| Wer                        | Wie                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------- |
| Kit, Skript, Betreuer      | `POST /api/v1/external/update` mit einem Schlüssel im Bereich `system:update`         |
| Administrator im Dashboard | Karte „Neue Fassung" unter Einstellungen → Aktualisierungen (`/api/update/fassung/*`) |

`system:update` ist **nicht** in `app:deploy` enthalten und in keinem Schlüssel
von selbst: wer eine App einspielen darf, darf damit nicht das Gerät
austauschen. Der Schlüssel entsteht für den Anlass und wird danach widerrufen:

```bash
bash scripts/util/kit-schluessel.sh anlegen "Update 0.8.15" system:update
curl -sk -X POST https://<geraet>/api/v1/external/update \
  -H "X-API-Key: aras_…" -H 'Content-Type: application/json' -d '{"fassung":"0.8.15"}'
curl -sk https://<geraet>/api/v1/external/update -H "X-API-Key: aras_…"   # Fortschritt
bash scripts/util/kit-schluessel.sh widerrufen aras_…
```

**Was das Gerät tut**, in dieser Reihenfolge:

1. **Vorprüfung** (synchron, Antwort `202` erst danach): das Gerät kennt seine
   Fassung, die genannte ist neuer (ein Gerät im Zwischenstand `JJJJMMTT-<sha>`
   vergleicht mit der Nummer seines Ordners, `arasul-0.8.14`), es läuft keine
   zweite Aktualisierung, 8 GB Platz sind frei, der Weg ist gangbar.
2. **Herunterladen**: `arasul-<Fassung>.tar.gz` und `.sha256` aus dem Release
   von `UPDATE_REPO`; die Prüfsumme muss stimmen, sonst wird das Paket
   verworfen und nichts verändert.
3. **Sichern**: dieselbe Sicherung wie jede andere (`sicherungsdienst.sichereJetzt`).
   Scheitert sie, ist hier Schluss; das Gerät ist unberührt.
4. **Übergabe an den Host.** Das Backend kann `install.sh` nicht selbst
   starten (kein `docker`, kein `sudo` im Container), und es wird mitten im Lauf
   abgeschaltet. Es startet einen **Hilfscontainer** (`arasul-aktualisierung`,
   gehört zu keinem Compose-Projekt, privilegiert, `nsenter` in den Host), der
   `scripts/deploy/fassung-einspielen.sh` **der laufenden Fassung** als der
   Benutzer des Installationsordners startet. Dass das Root-Rechte am Host sind,
   ist keine neue Eigenschaft: wer über den Docker-Proxy Container anlegen kann,
   kann das ohnehin; neu ist der benannte Weg und sein Bereich.
5. **Auspacken, `install.sh`, prüfen.** Dasselbe wie der Kundenweg oben: Umzug
   des Zustands per `rename`, Images bauen **während der alte Stapel läuft**,
   dann `down` und Start aus dem neuen Ordner. Danach wartet das Skript, bis jeder
   Container des Projekts gesund ist.
6. **Aufräumen**: Ordner abgegebener Fassungen (`ABGEGEBEN.txt`) **bis auf den
   letzten Vorgänger**, alte Pakete in der Ablage, verwaiste Images.

**Fortschritt lesbar:** `GET /api/v1/external/update` (und die Karte im
Dashboard) nennt `status`, `schritt` und die letzten 40 Zeilen des Protokolls.
Der Stand liegt in `data/updates/fassung/status.json` und `lauf.log`, zieht mit
dem Zustand um und wird vom NEUEN Backend gelesen, sobald es da ist. Ein Lauf,
der `laeuft` sagt, obwohl weder Backend noch Hilfscontainer arbeiten, heißt
`abgebrochen`. Während des Umschaltens ist das Gerät einige Minuten nicht
erreichbar; das ist keine Störung.

**Der Rückweg**, selbsttätig und auf Wunsch (`POST /api/v1/external/update/zurueck`):
der Ordner der vorigen Fassung trägt nur noch das Programm; sein `install.sh` mit
`--uebernehmen <neuer Ordner>` zieht den Zustand zurück. Scheitert `install.sh`
**vor** dem Umzug, liegt der Zustand noch dort und es ist nichts zu holen;
scheitert es **danach** oder wird das Gerät nicht gesund, zieht das Skript ihn
zurück (`status: zurueckgerollt`). Ein Ordner, der aus dem Deploy stammt und keine
`arasul-release.json` trägt, bekommt sie vorher aus der `.env` nachgetragen,
sonst nähme sein `install.sh` die Rückkehr nicht an.

**Was der Rückweg nicht kann:** Daten zurückdrehen. Er holt das **Programm** der
vorigen Fassung. Was die neue an der Datenbank geändert hat (Migrationen sind
additiv), bleibt; ob die vorige damit zurechtkommt, ist die Eigenschaft jeder
Migration, nicht des Rückwegs. Die Sicherung von Schritt 3 liegt bereit, falls auch
die Daten zurück sollen — das ist eine Wiederherstellung und die Entscheidung
eines Menschen.

**Gemessen:** CI und Probelauf am Orin, `scripts/test/fassung-einspielen-abnahme.sh`
(drei Artefakte, einspielen, aufräumen, zurück, ein Lauf läuft nur einmal, zwei
Pakete, die scheitern, ein Paket mit falscher Fassung: 71 Proben, ohne Bootstrap).
Zählung am Gerät vorher und nachher: `scripts/test/fassung-zaehlung.sh`.

**Am echten Orin am 02.10.2026: ROT beim Einspielen, GRÜN beim Rückweg.** Vom
Deploy-Stand `20261002-0b0266a` (Ordner `arasul-0.8.14`) auf `v0.8.15`, mit einem
eigenen Schlüssel `system:update` (danach widerrufen). Download, Prüfsumme,
Sicherung, Übergabe, Auspacken, Umzug und Bau der Images (rund sieben Minuten)
liefen durch. Dann hielt das Skript das Gerät für „nicht gesund" und ging nach
fünf Minuten zurück: **der Hilfscontainer trug den Healthcheck des Backend-Images
mit und meldete `unhealthy`**, und das Skript wartet auf _jeden_ Container des
Projekts. Der Rückweg selbst hat gehalten: `arasul-0.8.14` übernahm das Gerät
(Zustand per `rename` zurück, alle 13 Container und die sechs App-Stände gesund,
`SYSTEM_VERSION` wieder der Stand des Deploys). Zählung vorher gegen nachher:
Konten, Lizenz, App-Stände, Datenbankzeilen aller App-Datenbanken, Flows, Modelle
(mit Digest), Geheimnisse und Geräte-CA gleich; verschoben haben sich nur
`data/apps` (ein anderer Lauf legte um 04:13 die Probe-App `probe-sieben` an) und
die Indexdateien des Firmenordner-Dienstes (OpenCloud schreibt von selbst).

Zwei Dinge folgten daraus, beide behoben und in der Abnahme gemessen:

- Der **Selbstheilungsdienst** startete den „kranken" Hilfscontainer nach einer
  Viertelstunde neu, und derselbe Befehl lief ein zweites Mal los: ein zweiter
  Bau, der an einem 502 von Docker Hub scheiterte (`failed to fetch anonymous
token`), danach ein zweiter Rückweg. Jetzt: der Hilfscontainer hat keinen
  Healthcheck (`Healthcheck: NONE`) und entfernt sich selbst (`AutoRemove`), das
  Skript zählt ihn beim Warten nicht mit, und **ein Lauf läuft einmal** (steht
  seine Kennung schon im Protokoll, tut das Skript nichts).
- Der **Rückweg baut Images** und hängt damit an der Registry. Er versucht es
  deshalb bis zu dreimal. Ein Rückweg, der offline gehen soll, müsste ohne
  Metadatenabfrage bauen; das ist auf ARM64 offen. Auf x86 liegen die Images
  der vorigen Fassung noch am Gerät (J70).

**Zweiter Versuch am echten Orin am 02.10.2026, 11:14 bis 11:33: GRÜN.** Von
`arasul-0.8.14` auf `v0.8.15`, `POST /api/v1/external/update` mit einem Schlüssel
nur im Bereich `system:update` (danach widerrufen), kein Login als `admin`. Das
Protokoll liest sich über `GET …/update`: Paket geholt und geprüft, Sicherung
(12,9 GB, 28 Sekunden), Bau der Images bei laufendem Gerät (rund zehn Minuten),
Umschalten, Aufräumen, `fertig`. Danach 20 Container, alle gesund (`jetcam` hat
keinen Healthcheck), Oberfläche 200, `SYSTEM_VERSION` 0.8.15. Aufgeräumt:
`arasul-0.8.10` bis `-0.8.12` weg, `arasul-0.8.14` (abgegeben, `ABGEGEBEN.txt`)
bleibt als Rückweg. Zählung vorher gegen nachher gleich: Konten (Zeilen und Hash
der Zugänge), Lizenzdateien, Apps, App-Stände, App-Datenbanken, Flows, Modelle,
Firmenordner-Rechte; verschoben haben sich nur `api_keys` (+1, der Schlüssel für
den Lauf) und der Firmenordner (4381 auf 4417 Dateien, der Abgleich vom
Konto des Inhabers schreibt alle fünf Minuten weiter; nichts fehlt).

**Eine Fassung bringt ihr eigenes Skript mit, und das läuft beim nächsten
Einspielen.** `v0.8.15` wurde vor dem Fix des Hilfscontainers getaggt: wer auf
0.8.15 steht, startet sein nächstes Einspielen oder seinen Rückweg mit dem Skript
und dem Hilfscontainer von 0.8.15, also noch mit dem geerbten Healthcheck. Ein
Merge nach `main` rollt den Fix über `deploy.yml` in das laufende Verzeichnis;
bei einem Kunden ohne Deploy kommt er erst mit der Fassung, die ihn enthält, und
wirkt vom Einspielen danach.

**Rückweg am echten Orin am 02.10.2026, 11:36 bis 11:46: GRÜN.** Von `0.8.15`
zurück auf `arasul-0.8.14` mit `POST /api/v1/external/update/zurueck`, derselbe
Schlüssel (danach widerrufen, die alte Anfrage bekommt 401). Zehn Minuten, 20
Container gesund, Oberfläche 200, Version wieder `20261002-5137051`. Zählung vor
gegen nach gleich (Konten samt Hash, Lizenz, Apps, Flows, Modelle, Firmenordner-
Rechte); verschoben hat sich nur `api_keys` (+1, ein anderer Lauf) und der
Firmenordner (4418 auf 4435 Dateien, 424,4 auf 422,3 MB: OpenCloud schreibt und
räumt seine Indexe selbst, der Abgleich läuft weiter). Der Hilfscontainer trug
diesmal keinen Healthcheck, das Skript lief mit dem Fix aus dem Deploy.

**Release `v0.8.16` trägt den Fix, und der Orin steht darauf (02.10.2026, 11:50
bis 11:55): GRÜN.** Der Tag liegt auf der Spitze von `main` (`bc669a35`) und damit
hinter PR 831; im ausgepackten Artefakt steht der Fix in
`scripts/deploy/fassung-einspielen.sh`. Wer `0.8.15` hat, bekommt mit dem
nächsten Einspielen auf `0.8.16` noch das Skript von `0.8.15`; erst von `0.8.16`
an startet jedes Einspielen mit dem Fix aus der eigenen Fassung. Am Orin von
`arasul-0.8.14` auf `0.8.16` mit einem Schlüssel nur im Bereich `system:update`
(danach widerrufen, die alte Anfrage bekommt 401): in vier Minuten `fertig`,
Ordner `arasul-0.8.16`, `SYSTEM_VERSION=0.8.16`, Oberfläche 200, 21 Container,
alle gesund (`jetcam` hat keinen Healthcheck), kein Hilfscontainer übrig. Zählung
gleich bei Konten samt Hash der Zugänge, Lizenzstufe und Konten, Modellen,
Geheimnissen und Geräte-CA. Verschoben hat sich nur, was nicht vom Einspielen
kommt: der Firmenordner (4435 auf 4453 Dateien, der Abgleich läuft weiter) und
eine App samt Flow, die ein anderer Lauf um 12:08 am Gerät angelegt hat, 14
Minuten nach dem Ende des Einspielens. `/api/download` der Website verlangt einen
Lizenz-Token (400 `token_fehlt` ohne); die Fassung löst sie über das neueste
Release auf, und das ist jetzt `v0.8.16`.

**Release `v0.8.17` ist veröffentlicht (02.10.2026, 14:24, J39); der Orin ist
bewusst nicht eingespielt.** Der Tag liegt auf der Spitze von `main` (`86f4740d`)
und enthält damit PR 845 bis 848. Der Release-Lauf ist grün, die Prüfsumme der
heruntergeladenen `.tar.gz` stimmt mit der `.sha256` überein, und `v0.8.17` steht
als „Latest“, also löst `/api/download` es als neueste Fassung auf (ohne Token
nicht unmittelbar gemessen). Das Einspielen über das Kit misst die Karte
update-wie-ein-kunde.

**`~/arasul-aktuell`** ist kein Teil des Weges. Das Repo kennt den Namen nicht,
das Skript findet die laufende Fassung über seinen eigenen Ort
(`dirname/../..`), und der Verweis zeigte am Orin ins Leere, ohne dass etwas
brach. Er wurde nicht angelegt.

### Nachts selbst einspielen (M5, 04.10.2026)

Dieselben Wege wie oben, nur zu einer festen Zeit und ohne Mensch davor:
`services/betrieb/nachtUpdate.js` prüft jede Minute, ob der Schalter
(`system_settings.update_nachts`, aus als Vorgabe) an ist und die Uhr des Geräts
zwischen 02:00 und 04:00 steht; gestartet wird nur bis 03:30
(`LETZTER_START`), damit Bau, Gesundheitsprüfung und ein Rückfall vor 04:00
durch sind. Wer dann die Zeile des Fensters in
`update_nacht_laeufe` anlegt (eindeutig je Datum), ruft `fassungsdienst.spieleEin`:
Vorprüfung, Paket mit Prüfsumme, **Sicherung als eigener Stand `fuer:update`**
(scheitert sie, kein Update), Übergabe an `fassung-einspielen.sh`, das nach dem
Bau auf gesunde Container wartet und sonst auf die vorige Fassung zurückgeht.
Das Ergebnis kennt erst das Backend NACH dem Umschalten: es liest `status.json`
über die Kennung des Laufs und schließt die Zeile ab. Der Rückfall holt das
Programm zurück, nicht die Daten (siehe oben). Der Trockenlauf
(`POST /api/update/fassung/nachts/trockenlauf`) macht dieselbe Vorprüfung und
sieht nach, ob die Sicherung vorher an die Reihe käme (läuft gerade eine, ist
die Nacht übersprungen). Eine misslungene letzte Sicherung nennt er als
Warnung, nicht als Grund: die Nacht legt eine frische an und fragt nach der
letzten nicht.

### `./arasul update` ist weiterhin kein Update

Es lädt oder baut nur die Images des lokalen Baums neu und holt
keinen neuen Stand. Den alten Weg über ein `.araupdate`-Paket gibt es seit dem
06.10.2026 nicht mehr; er lief an keinem Gerät (kein `docker`-Programm im
Backend-Container). Der Weg auf eine neue Fassung ist das Artefakt, und seit
J39 spielt das Gerät es selbst ein (oben).

## Die Adresse des Artefakts

Die Website fragt zur Laufzeit nach dem **neuesten Release** und nimmt dessen
`.tar.gz` (seit 22.09.2026; `ARA_INSTALLER_URL` ist nur noch der Rückfall). Ein
Release anlegen heißt also ausliefern, spätestens nach zehn Minuten:

```
https://github.com/koljaschoepe/arasul-jet/releases/download/v<Fassung>/arasul-<Fassung>.tar.gz
```

`arasul.de/api/download` streamt diese Datei hinter dem Kunden-Token;
`arasul.de/api/install` liefert ein kleines Shell-Skript, das sie lädt,
auspackt und die Installation startet. Es ruft `./arasul bootstrap`; der gibt aus
einem frischen Artefakt an `install.sh` ab (`uebergib_an_install`, gemessen in
`scripts/test/bootstrap-uebergabe.sh`).

Ohne die Website geht es direkt:

```bash
curl -fsSLO https://github.com/koljaschoepe/arasul-jet/releases/download/v1.2.0/arasul-1.2.0.tar.gz
curl -fsSLO https://github.com/koljaschoepe/arasul-jet/releases/download/v1.2.0/arasul-1.2.0.tar.gz.sha256
sha256sum -c arasul-1.2.0.tar.gz.sha256
tar xzf arasul-1.2.0.tar.gz
cd arasul-1.2.0
./install.sh
```

## Was `install.sh` tut

Es ist eine dünne Schicht über `./arasul bootstrap`. Es legt an, was der
Bootstrap voraussetzt und was ein unbeaufsichtigter Lauf nicht erfragen kann:

1. Fassung aus `arasul-release.json` lesen. Fehlt sie, bricht es ab — ein Gerät
   ohne Fassung nimmt später keine Aktualisierung an, und das fällt erst
   Monate später auf.
2. Voraussetzungen prüfen, **alle auf einmal und vor der ersten Änderung**
   (`scripts/lib/vorabpruefung.sh`): Programme, Benutzer mit UID 1000, Kerne,
   Arbeitsspeicher, freier Platz, Docker und Compose, belegte Ports,
   Erreichbarkeit der Bildquellen. Je Verstoß steht die Abhilfe daneben. Eine
   Aktualisierung prüft nur die Programme und Docker.
3. **Nachsehen, ob es dieses Gerät schon gibt** (`scripts/lib/installation.sh`).
   Läuft es in einem anderen Verzeichnis, zieht sein Zustand hierher um und aus
   der Installation wird eine Aktualisierung — siehe
   [Das Artefakt aktualisiert](#das-artefakt-aktualisiert). Gibt es Volumes
   dieses Projekts, aber keine dazu passende Installation, **hält es an**.
4. `.env` schreiben (`scripts/interactive_setup.sh --non-interactive`). Ohne
   `--passwort` erzeugt es ein Startpasswort. Eine vorhandene bleibt, wie sie
   ist — bis auf `SYSTEM_VERSION`, `BUILD_HASH` und `MDNS_NAME`.
5. Netzname setzen (`scripts/setup/setup-mdns.sh`): DHCP-Name über
   NetworkManager plus Avahi für `.local`; **der Systemname bleibt** (J35).
   Scheitert es, steht der Grund da. Siehe
   [NETZNAME_UND_ZERTIFIKAT.md](NETZNAME_UND_ZERTIFIKAT.md).
6. `arasul-platform.service` installieren, damit das Gerät nach einem Neustart
   von selbst hochkommt (in der richtigen Reihenfolge, nicht dreizehn Container
   gleichzeitig auf einem gerade gestarteten Orin). **Vor** dem Bootstrap, weil
   der Bootstrap mit der Erstausgabe endet und nichts sie nach oben schieben
   soll. Bei einer Aktualisierung ist derselbe Schritt der, der die Unit vom
   alten auf das neue Verzeichnis umhängt.
7. `./arasul bootstrap` — Hardware, Zertifikate, Images laden oder bauen, Datenbank,
   Dienste, Admin, Kit-Schlüssel, **Standardmodell** (im Hintergrund, siehe
   unten), Rauchtest, Härtung, **Erstausgabe**. Der Bootstrap
   sagt das letzte Wort; `install.sh` gibt an ihn ab (`exec`). Bei einer
   Aktualisierung `--aktualisierung`: dann bleiben Administrator und
   Kit-Schlüssel, wie sie sind, und der alte Stapel wird erst abgeschaltet,
   wenn die neuen Images stehen.

Optionen:

```bash
./install.sh                          # Passwort wird erzeugt und einmal gezeigt
./install.sh --passwort 'Geheim123'   # Passwort vorgeben
./install.sh --name werkstatt         # anderer Netzname als `arasul`
./install.sh --ohne-lokale-ki         # x86-Server ohne Grafikkarte: ohne Sprachmodelle
./install.sh --mit-lokaler-ki         # mit Sprachmodellen, ohne Rückfrage
./install.sh --zugang privat          # nur über ein privates Netz (siehe unten)
./install.sh --private-adresse 10.0.0.2 # diese Adresse des privaten Netzes nehmen
sudo ./install.sh --benutzer-anlegen  # Server nur mit root: Benutzer mit UID 1000 anlegen
./install.sh --uebernehmen /pfad/alt  # die vorhandene Installation von Hand nennen
./install.sh --nur-vorbereiten        # bis vor den Bootstrap, für die Prüfung
```

### Abgebrochen: derselbe Befehl geht weiter (J72)

Bricht die Erstinstallation ab (Netz weg, Neustart, Fehler in einem Schritt),
setzt derselbe Befehl sie fort. Vor der `.env` legt `install.sh` den Zettel
`config/device/erstinstallation-offen` ab, der Bootstrap nimmt ihn nach dem
grünen Rauchtest weg. Solange er liegt, ist jeder weitere Lauf eine
**Erst**installation: Geheimnisse und Datenbank bleiben, gehärtet wird
vollständig, und die Erstausgabe nennt Startpasswort, Kit-Schlüssel und
Wiederherstellungscode noch einmal. Das gilt auch

- **als root nach `--benutzer-anlegen`:** der Benutzer und sein Ordner sind schon
  da, der Lauf geht dort weiter;
- **mit einer neueren Fassung:** sie kommt daneben und übernimmt den Stand, den
  Zettel eingeschlossen.

Der Zettel gilt sieben Tage. Danach ist es ein Gerät in Betrieb, und ein Update
legt ihm SSH nicht ungefragt um. `--uebernehmen` und das Einspielen aus der
Oberfläche setzen nie eine Erstinstallation fort. Ein Abbruch mit 0.12.0 oder
älter hat keinen Zettel; er gilt als offen, wenn das Startpasswort noch im
Klartext in der `.env` steht und es keine Datenbank gibt.

### Wer das Gerät erreicht (J69)

| Zugang        | Ports 80, 443, 8443 hören auf                                 | Wann                                                                 |
| ------------- | ------------------------------------------------------------- | -------------------------------------------------------------------- |
| `firmennetz`  | allen IPv4-Adressen                                           | von selbst auf einem Rechner ohne öffentliche Adresse                |
| `privat`      | der Adresse des privaten Netzes, ohne ein solches `127.0.0.1` | von selbst auf einem Server im Internet, sonst mit `--zugang privat` |
| `oeffentlich` | allen Adressen, IPv6 nur mit eigenem Netz (siehe unten)       | nur ausdrücklich, und erst wenn niemand mehr ein Startpasswort hat   |
| (kein Wert)   | allen Adressen                                                | Geräte von vor 0.11.0; eine Aktualisierung ändert daran nichts       |

Als Server im Internet gilt ein Rechner mit öffentlicher IPv4, mit öffentlicher
IPv6 ohne private IPv4, oder bei einem bekannten Anbieter
(`scripts/lib/zugang.sh`). Die Grenze ist die Adresse, auf der Docker den Port
veröffentlicht, nicht die Firewall: Docker schreibt eigene Regeln an ufw vorbei.

Kommt das private Netz erst später oder mit einer anderen Adresse, zieht der
Docker-Watchdog die Bindung innerhalb einer Minute nach. Ansehen und ändern:

```bash
./arasul zugang                              # wer dieses Gerät erreicht
./arasul zugang pruefen [--json]             # wer vor dem Öffnen noch etwas tun muss
./arasul zugang privat [adresse|automatisch] # nur das private Netz
./arasul zugang oeffentlich [name]           # alle Adressen; name = Domain des Servers
```

**Die private Adresse bleibt gemerkt (J78).** Eine mit `zugang privat <adresse>`
genannte steht in `ARASUL_PRIVATE_ADRESSE`, auch während das Gerät öffentlich ist;
`zugang privat` ohne Angabe kehrt zu ihr zurück. Gibt es sie am Gerät nicht mehr,
aber ein anderes privates Netz, gilt das. `zugang privat automatisch` vergisst sie.

**`zugang pruefen` liest nur (J78).** Es nennt, wer noch ein Startpasswort und
welcher Administrator keinen zweiten Faktor hat. Mit `--json` kommt eine Zeile,
die das Ara-Kit liest:

```json
{
  "version": 1,
  "konten": 3,
  "startpasswort": ["petra"],
  "administratoren": ["admin", "chefin"],
  "ohne_zweiten_faktor": ["chefin"],
  "oeffentlich_moeglich": false
}
```

`oeffentlich_moeglich` heißt: `zugang oeffentlich` lehnt nicht wegen der Konten
ab. Ein fehlender zweiter Faktor hindert es nicht. Antwortet die Datenbank nicht,
bleibt die Ausgabe leer und die Rückgabe ist 1. Ein Gerät vor 0.23.0 kennt den
Befehl nicht, Rückgabe ebenfalls 1.

`--zugang oeffentlich` installiert deshalb erst einmal `privat` und nennt am
Ende die zwei Schritte: Passwort wechseln, dann `./arasul zugang oeffentlich`.

Im Zugang `oeffentlich` entscheidet das Backend über Startpasswörter (J75): eine
Sitzung mit einem Passwort, das ein anderer gesetzt hat, erreicht nur die Wege
des Wechsels (`services/auth/oeffentlich.js`), und der Firmenordner bekommt
ein solches Passwort nicht. Ebenso erreicht ein Administrator ohne zweiten Faktor
nur die Wege der Einrichtung (J71); `./arasul zugang oeffentlich` nennt ihre
Zahl. Terminal und `POST /api/auth/setup` sind dort zu, und ohne ein Konto lehnt
der Befehl ab.

**IPv6 im Zugang `oeffentlich` (J71).** Ohne Netz mit IPv6 reicht Docker diese
Verbindungen durch `docker-proxy`, und Traefik sieht für jeden Aufrufer dieselbe
Adresse; die Drosseln der Anmeldung zählen aber je Adresse. `ARASUL_EINGANG=ipv6` gibt
Traefik deshalb ein eigenes Netz (`compose/eingang/ipv6.yaml`), und die Adresse
bleibt erhalten. Das braucht Docker 28; fehlt es, hört Arasul öffentlich nur auf
IPv4 (`zugang_eingang` in `scripts/lib/zugang.sh`).

**Eigene Domain (J71).** `./arasul domain <name>` setzt `ARASUL_DOMAIN`, siehe
[NETZNAME_UND_ZERTIFIKAT.md](NETZNAME_UND_ZERTIFIKAT.md#eigene-domain-mit-öffentlichem-zertifikat-j71).

Eingriffe außerhalb des Arasul-Ordners (Benutzer anlegen, Härtung von SSH und
Firewall) geschehen mit Tastatur nur nach einer Rückfrage, ohne Tastatur nach
den Schaltern.

### Kleine Server (J69)

Ab 2 Kernen und 4 GB Arbeitsspeicher. Unter 14 GB nimmt die Installation
kleinere Grenzen je Dienst und `postgresql.klein.conf`. Die Images kommen fertig
vom Release; was gebaut werden muss, entsteht nacheinander. 8 GB sind die Empfehlung, sobald Apps dazukommen.

### Das Standardmodell kommt mit (J35, 25.09.2026)

Bis zum 25.09.2026 holte die Installation **kein** Modell. Der Bootstrap gab
einen Hinweis aus, und wer ihn befolgte, lief in den zweiten Fehler: der
Healthcheck von `llm-service` verlangte ein geladenes Modell, die
Selbstheilung startete den Dienst alle fünf Minuten neu — mitten im Download
—, die Teildatei blieb leer, und jeder weitere Pull endete mit EOF. Ein Kunde,
der das Gerät einschaltete, hatte kein antwortendes Modell.

Seither:

- **Ein Gerät ohne Modell ist gesund.** `services/llm-service/healthcheck.sh`
  meldet eine leere Modellliste als Warnung, nicht als Ausfall.
- **Der Bootstrap holt `LLM_MODEL` selbst**, im Hintergrund
  (`scripts/util/modell-holen.sh`, Log unter `logs/modell-holen.log`, am Orin
  rund eine Stunde für 17,7 GB). Die Erstausgabe nennt die Logdatei. Während
  des Downloads steht das Wartungsfenster (`logs/wartung.aktiv`, Grund
  `modell-holen <kennung>`), ein abgebrochener Download wird wiederholt, und
  danach wird der **Digest** geprüft. Von Hand: `./arasul modell`.
  `MODELL_HOLEN=false` lässt den Schritt aus.
- **Ein stehender Download wird erkannt** (J35, 26.09.2026). Bis dahin durfte
  ein Versuch vier Stunden dauern, und am Orin stand einer mit DNS-Fehler im
  Container bei 15 % — Ollama schickte weiter Zeilen, der Stand bewegte sich
  nicht. Jetzt gilt ein Versuch nach fünf Minuten ohne Fortschritt als stehend
  (`MODELL_HOLEN_STILLSTAND_SEKUNDEN`): der Pull wird im Container beendet,
  `llm-service` neu gestartet (Ollama lädt eine Schicht sonst im Hintergrund
  weiter, und der nächste Versuch hinge am selben Download), und es geht an
  den schon geladenen Teilen weiter. Nach `SIGTERM`, `SIGINT` oder `SIGHUP`
  ist das Wartungsfenster zu, und kein letzter Herzschlag macht es wieder auf.
- **Zurückgelegte Modelle sind keine Daten eines Geräts.** Der Werksreset
  behält die Modell-Volumes, und `install.sh` zählt sie seit J35 nicht mehr
  als Spur eines fremden Geräts — vorher brach der Installer nach einem Reset
  mit „Zustand ohne Zuhause" ab. Welche Volumes Modelle sind, steht einmal in
  `scripts/lib/installation.sh` (`modell_volumes`); der Werksreset liest es
  von dort.
- **Der Pull ist wiederholbar.** Das Standardmodell kommt aus der offiziellen
  Ollama-Bibliothek (`qwen3.8:27b-q4_K_M`), und `config/modelle/kurzliste.json`
  trägt je Modell den sha256 des Manifests. Hugging Face (`hf.co/…`) erzeugt
  sein Manifest beim Abruf — am 25.09.2026 lieferte der config-Blob 404, und
  die Kennung zeigte auf eine andere Datei. Eine alte `hf.co`-Kennung in der
  `.env` eines Bestandsgeräts zieht der Bootstrap auf den Standard nach.
- **Vor jedem Release** fragt `scripts/test/modell-digest.py` die Registry
  (Schritt in `release.yml`): Manifest-Digest, jeder Blob abrufbar in der
  Länge des Manifests, die kleinen ganz nachgerechnet.

### Die Härtung meldet, was sie tut (J35)

`scripts/security/haerten.sh` (vom Bootstrap gerufen) härtet SSH und setzt die
Firewall, **mit `sudo -n`** — eine Passwortfrage gibt es nicht. Geht das nicht,
steht eine Warnung mit Grund und dem Befehl zum Nachholen da; bis J35 lief sie
ohne sudo, und `2>/dev/null` verschluckte den Grund. **Ändert sich der
SSH-Port** (Vorgabe `SSH_PORT=2222`), steht eine Warnung „SSH-Port geändert"
in der Ausgabe (das Ara-Kit sammelt solche Zeilen ein), die Zeile
`ARASUL_SSH_PORT=<port>`, der Port in `config/ssh-port` und in der
Erstausgabe. Die Firewall lässt mDNS (5353/udp) und die Tailscale-Schnittstelle
offen. Abschalten: `ENABLE_SSH_HARDENING=false`, `ENABLE_FIREWALL=false` in
der `.env` oder der Umgebung.

**Der alte Port schließt erst, wenn der neue belegt ist** (J72,
`scripts/security/ssh-umzug.sh`). Bis 0.12.0 blieb SSH auf Ubuntu 24.04 auf Port
22, weil dort `ssh.socket` den Port hält, und die Firewall ließ nur noch 2222
herein: der Server war zu. Seither:

1. SSH hört auf dem neuen **und** dem alten Port. Am neuen gilt die Härtung (nur
   Schlüssel, nur dieser Benutzer), am alten alles wie vorher. Antwortet der neue
   nicht, ist die alte Einstellung sofort wieder da und eine Warnung nennt den Grund.
2. `arasul-ssh-umzug.timer` sieht alle 15 Sekunden ins Protokoll von SSH. Hat sich
   der Benutzer **von einem anderen Rechner** über den neuen Port angemeldet,
   schließt der alte, auch in Firewall und fail2ban, und der Timer räumt sich weg.
   Offene Sitzungen laufen weiter.

Lässt die Firewall des Anbieters 2222 nicht durch, bleibt also der alte Zugang.
Ansehen und von Hand abschließen:

```bash
sudo bash scripts/security/ssh-umzug.sh offen         # der alte Port, solange er offen ist
sudo bash scripts/security/ssh-umzug.sh abschliessen  # sofort schließen, ohne Beleg
```

**Eine Aktualisierung härtet nicht nach** (J35, 27.09.2026). Das Update von
0.8.10 auf 0.8.11 am Orin hat SSH ungefragt von 22 auf 2222 gelegt, Passwörter
gesperrt und ufw samt fail2ban eingeschaltet; das Kit klopfte danach ins Leere.
Seither gilt:

| Lauf                                  | SSH, ufw, fail2ban                            |
| ------------------------------------- | --------------------------------------------- |
| Erstinstallation                      | gehärtet (Port 2222, nur Schlüssel, Firewall) |
| Erstinstallation mit `--ssh-behalten` | bleiben, wie sie sind (Kit: `--keep-ssh`)     |
| Fortgesetzte Erstinstallation         | gehärtet wie die erste                        |
| Aktualisierung (vorhandenes Gerät)    | bleiben, wie sie sind                         |
| Aktualisierung mit `--haerten`        | gehärtet                                      |

`install.sh` sagt vor dem Bootstrap in einem Satz, was es an SSH tun wird, und
die Schlussmeldung sagt, was geschah (`config/ssh-satz`, geschrieben von
`scripts/security/haerten.sh`), etwa: „SSH bleibt, wie es ist (Port 22,
Anmeldung mit Passwort erlaubt): eine Aktualisierung härtet nicht nach." Der
Port steht weiter als `ARASUL_SSH_PORT=` in der Ausgabe und in
`config/ssh-port` — bei einer Aktualisierung der wirkliche, nicht der Sollwert.

## Was der Werksreset tut, und was er ausdrücklich nicht tut

`scripts/setup/factory-reset.sh` macht aus einem benutzten Gerät ein leeres.
Seit J81 (01.01.2027) hat es zwei Wege hinein: von Hand mit `sudo`, und als Knopf
**Verwaltung → Daten → Vor Rückgabe oder Verkauf alles löschen**
(`--weitergabe`, gestartet vom Backend über einen Hilfscontainer am Host wie eine
Aktualisierung). Zwei Regeln, beide aus der Messung vom 28.08.2026:

**Er installiert nichts.** Bis dahin rief er zum Schluss `preconfigure.sh`;
das schrieb eine eigene `.env` und zog daraus ein Modell — dreißig Minuten
gegen einen `llm-service`, der gerade erst startete, und danach gehörte die
`.env` root, sodass `./install.sh` als normaler Benutzer nicht mehr an ihr
vorbeikam. Ein Reset, der schon halb installiert, ist eine **zweite**
Installation, die von der ersten abweicht. Der Aufruf ist raus.

**Er räumt alles Eigene weg**, auch was `docker compose down -v` nicht kennt:
jeden Container, dessen **Name mit `arasul-` beginnt** oder der ein **Etikett
`arasul.*`** trägt, die am Gerät gebauten App-Images (Etikett `arasul.app`), und
jedes Volume dieses Geräts — auch die aus früheren Projektnamen. Genau die
blieben am Orin stehen: die Volumes trugen die Datenbank des vorigen Kunden in
die nächste Installation, und zehn `arasul-sandbox-*` samt einem
`arasul-skills-sandbox` liefen nach dem Reset weiter, weil der Filter bis zum
28.08.2026 nur `arasul-app-*` traf. Was weder das eine noch das andere Merkmal
hat, bleibt stehen: ein Werksreset räumt sein eigenes Gerät auf, nicht den
Rechner eines Fremden. Erhalten bleiben nur die KI-Modelle, ihre Volumes fasst
das Skript nicht an (`--mit-modellen` löscht auch sie).

**Er misst nach.** Kein Fehler hält den Löschteil an; am Ende sieht das Skript an
jeder Stelle nach, ob sie leer ist, schreibt `WEITERGABE-BERICHT.txt` in den
Installationsordner und endet mit `1`, wenn etwas blieb. Beim Knopf bleiben
`dashboard-backend` und `reverse-proxy` bis zuletzt stehen, damit dieser Bericht im
Browser ankommt; hat der Browser ihn, oder nach zehn Minuten, gehen auch sie. Der
Prüfstand (`CONTAINER_PREFIX`) bietet den Knopf nicht an, das Skript träfe das echte
Gerät daneben.

**Er überschreibt nicht.** Gelöscht ist auf einer SSD ohne Verschlüsselung nicht
unlesbar; das Skript ruft `fstrim`, verspricht damit aber nichts. Kopien auf
Datenträgern und am Ziel außer Haus bleiben.

Belegt in der CI, Job `Weitergabe` (`scripts/test/weitergabe-abnahme.sh`): dieselbe
Suche findet Marker und echte Geheimnisse vorher an jeder Stelle und nachher nirgends,
und die beiden kleineren Stufen der Oberfläche fassen nichts davon an. **Nie am
Arbeitsgerät auslösen, auch nicht zur Probe.**

Lief der Reset mit `sudo`, gibt er das Verzeichnis am Ende an den aufrufenden
Benutzer zurück.

## Die Erstausgabe: was der Bootstrap einmal sagt

Am Ende stehen zwei Dinge auf dem Bildschirm, und von beiden speichert das
Gerät nur einen bcrypt-Abdruck:

- **Das Startpasswort des Administrators** (wenn `install.sh` es erzeugt hat).
  Beim ersten Anmelden wird es gewechselt (`passwort_vom_admin`, Phase D1).
- **Der Deploy-Schlüssel für das Ara-Kit**, Bereich `app:deploy`. Mit ihm rollt
  ein Partner Apps auf dieses Gerät, ohne SSH und ohne Passwort (Phase C5).

Beides schreibt `scripts/util/erstausgabe.sh`, und zwar an **zwei** Orte: auf
die Konsole und in **`config/secrets/erstausgabe.txt`** (Rechte `600`, nur für
den Besitzer lesbar). Die Datei sagt in ihrer ersten Zeile, dass sie nach dem
Lesen zu löschen ist:

```bash
cat config/secrets/erstausgabe.txt
shred -u config/secrets/erstausgabe.txt
```

**Beides erscheint immer**, auch wenn der Rauchtest rot war, und immer **vor**
dem Fehlerbericht. Das ist der Fund des zweiten Werksresets vom 28.08.2026: die
Installation war in Ordnung — zehn Container healthy, Admin und Kit-Schlüssel
angelegt —, aber der Rauchtest stieß jeden Dienst nur einmal an, statt wie der
Deploy auf ihn zu warten. Das `dashboard-frontend` war neun Sekunden später
healthy, der `self-healing-agent` noch in seiner Startphase, `install.sh` endete
mit `1`, und die Zusammenfassung stand im grünen Zweig. Der Kit-Schlüssel war
angelegt, und gesehen hat ihn niemand. Ein Fehlerbericht ist nachlesbar, ein
einmal gezeigtes Geheimnis nicht.

Der Kit-Schlüssel läuft nicht ab. In der Oberfläche steht er unter **Verwaltung →
Gerät → Schlüssel für das Ara-Kit**, dort lässt er sich ersetzen und widerrufen.

Verloren? Einen neuen anlegen und den alten widerrufen, denn `anlegen` entwertet
keinen. In der Oberfläche geht beides in einem Schritt, am Gerät so:

```bash
bash scripts/util/kit-schluessel.sh liste
bash scripts/util/kit-schluessel.sh anlegen "Kit von Firma Meier"
bash scripts/util/kit-schluessel.sh widerrufen aras_ab12cd3
```

## Was gefallen ist, und warum

| Weg                                         | Stand                   | Begründung                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/deploy/create-factory-image.sh`    | gestrichen              | Baute Images auf einem Quellgerät und packte sie mit. Das Artefakt aus der CI kann das nicht (x86, keine GPU) und braucht es nicht: das Gerät baut selbst. Zwei Auslieferungswege wären zwei Geräte-Zustände.                                                                                                                                                                                                                      |
| `scripts/deploy/factory-install.sh`         | gestrichen              | Der Einstiegspunkt des Factory-Images. Fällt mit ihm; `install.sh` ist der eine Einstiegspunkt.                                                                                                                                                                                                                                                                                                                                    |
| `scripts/deploy/create-deployment-image.sh` | gestrichen              | Dritter Packer derselben Art, und er lud `llama3.1:8b` vor — ein Modell, das seit Phase C8 nicht mehr im Katalog steht. Er lieferte also aktiv Falsches aus.                                                                                                                                                                                                                                                                       |
| `packaging/build_deb.sh` + `DEBIAN/`        | gestrichen              | Ein `.deb` der Plattform. Niemand rief es auf, keine Zeile Dokumentation beschrieb den Weg, und die Auslieferung ist ein Tarball mit Einstiegspunkt. Die **systemd-Units** unter `packaging/arasul-platform/etc/` bleiben: `install.sh` und `./arasul bootstrap` installieren sie.                                                                                                                                                 |
| `scripts/deploy/create-update-package.sh`   | gestrichen (06.10.2026) | Erzeugte die signierten `.araupdate`-Pakete für den Offline-Weg über USB. Der Weg lief nie: das Backend hat kein `docker`-Programm, und `usb_monitor.py` rief eine Route, die es nicht gab. Mit ihm fielen `updateService`, der USB-Monitor, `scripts/util/arasul-usb-trigger.sh`, die udev-Regel und `docs/ops/UPDATE_SYSTEM.md` (Totcode-Prüfung). Updates laufen über `/api/update/fassung` (J39), ohne Netz über das Artefakt. |
| Datei `VERSION`                             | gestrichen              | Siehe oben.                                                                                                                                                                                                                                                                                                                                                                                                                        |

## Abnahme

```bash
# Am Gerät, der zerstörende Teil:
sudo bash scripts/setup/factory-reset.sh
curl -fsSL https://www.arasul.de/api/install | sh -s -- --token=IHR_INSTALLATIONSCODE

# Am Gerät, direkt danach: lief der Bootstrap bis zum Ende durch?
bash scripts/test/bootstrap-abnahme.sh

# Vom Arbeitsrechner, alles über die Schnittstelle:
ssh -f -N -L 8443:localhost:443 jetson
ARASUL_PASSWORT=... bash scripts/test/auslieferung-abnahme.sh
```

Drei Stufen, und jede misst etwas, das die anderen nicht sehen:

| Wo                                  | Was                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI, Job `Installation`              | Baut das Artefakt, packt es aus und startet `./install.sh --nur-vorbereiten` darin. Danach: `.env` da und mit 600, `SYSTEM_VERSION` aus dem Bau, `validate-dependencies.sh` findet seine Compose-Datei, `docker compose config` schweigt, `erstausgabe.sh` nennt beide Geheimnisse und legt `config/secrets/erstausgabe.txt` mit 600 an, `bootstrap-abnahme.sh --trocken` grün.                                                                                                                                                                                                                                                           |
| CI, `aktualisierung-abnahme.sh`     | Derselbe Job, zweiter Zug: Artefakt A installieren, den Zustand eines benutzten Geräts anlegen (Geheimnisse, Geräte-CA, eine App, ein Flow, eine Sicherung, Protokolle), Artefakt B daneben auspacken und `./install.sh` darin — **ohne** ihm zu sagen, wo A steht. Gemessen wird: dieselben Geheimnisse, jedes Zustandsstück da, neue Fassung, Rechte unverändert, A leer und mit `ABGEGEBEN.txt`, `./arasul` weigert sich dort. Dazu die Gegenprobe (Volumes ohne auffindbare Installation → Abbruch, ohne eine `.env` zu schreiben) und der Weg von Hand (`--uebernehmen`).                                                            |
| CI, `aktualisierung-von-release.sh` | Derselbe Job: das veröffentlichte Paket 0.9.0 (an seiner Prüfsumme gemessen) legt das Gerät an und spielt diesen Stand mit seinem eigenen `fassung-einspielen.sh` ein. Beide KI-Dienste, jeder andere Dienst und jedes Volume von vorher bleiben, auch neben dem Firmenordner und nach dem Rückweg. Gemessen an dem, was Compose starten würde, ohne Bau der Images.                                                                                                                                                                                                                                                                      |
| CI, Job `Ohne lokale KI`            | `./install.sh --ohne-lokale-ki` bis zum Ende auf x86 ohne Grafikkarte: anmelden, App einspielen, ein Flow ohne KI-Schritt mit Freigabe durch eine zweite Person, auch über einen Neustart (J73), mit KI-Zugang ohne einen Aufruf beim Anbieter, auch wenn der gestört ist, und mit lokaler KI ohne Modell (J77), Flow gegen eine feste OpenAI-Antwort, der KI-Zugang des Geräts mit Belegfoto, Bild und Rollenmodell (J67), sichern, Neustart über die systemd-Einheit, Status OK, keine Heilung, Speicher je Dienst; zuletzt ein Anbieter, der eingetragen wird, während ein Lauf wartet (J79) (`scripts/test/ohne-ki-abnahme.sh`, J66). |
| CI, Job `Fertige Images`            | Ein leerer x86-Rechner installiert, aktualisiert und geht zurück, ohne einen Bau: jeder Container läuft mit dem Digest aus dem Artefakt, der Bau-Zwischenspeicher bleibt leer. Danach ein Update, bei dem Dateien fehlen und eine verdreht ist. Mit Dauer und Platte, in beiden Speicherarten von Docker (`scripts/test/fertige-images-abnahme.sh`, J70).                                                                                                                                                                                                                                                                                 |
| CI, Job `Mietserver`                | Zweimal, mit gebauten und mit geladenen Images. Eine VM mit 2 Kernen, 4 GB, ohne IPv6 im Kern und mit öffentlicher Adresse: Vorabprüfung, Benutzer anlegen, die Abnahme ohne lokale KI, dann Portprüfung von einer zweiten Adresse über IPv4 und IPv6, mit Gegenprobe (`scripts/test/mietserver-vm.sh`).                                                                                                                                                                                                                                                                                                                                  |
| `bootstrap-abnahme.sh`              | Am Gerät nach dem Reset: laufen alle Dienste bis `document-indexer` und `self-healing-agent`, gibt es einen gültigen Kit-Schlüssel, antwortet `/api/health`, sind die App-Container von vorher weg.                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `auslieferung-abnahme.sh`           | Über die Schnittstelle: Fassung, CA-Zertifikat, Namen im Zertifikat, TLS ohne SNI, Kit-Schlüssel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

Warum es den CI-Job gibt: bis zum 28.08.2026 prüfte die Auslieferung nur, ob
die Dateien **im** Artefakt liegen. Ausgeführt wurde es nie. Von den fünf
Funden des ersten Versuchs am Orin wären vier hier aufgefallen — vier
Wegewechsel und eine Zuweisung, alle ohne Jetson-Hardware messbar.

Was auch der CI-Job nicht beweisen kann: dass die Installation aus dem Artefakt
kam **und** dass zwölf ARM64-Images sich am Gerät bauen lassen. Dafür bleibt
der Ablauf oben. Für die Aktualisierung heißt das dasselbe: der Umzug des
Zustands, der Abbruch bei Zweideutigkeit und die Rechte danach sind gemessen;
was am Gerät noch aussteht, ist der Neubau der Images und der Start aus dem
neuen Verzeichnis. Der Lauf folgt, wenn der Dauerlauf A7 durch ist.

```bash
# Am Gerät, wenn A7 durch ist (Kundenweg, von einer Fassung auf die nächste):
tar xzf arasul-<neu>.tar.gz -C /home/arasul
cd /home/arasul/arasul-<neu> && ./install.sh
docker inspect -f '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' \
  $(docker ps -q --filter label=com.docker.compose.project=arasul-platform) | sort -u
```

Die letzte Zeile ist die Probe darauf, dass **kein** Container mehr aus dem
alten Verzeichnis läuft — genau das war am 28.08.2026 bei `docker-proxy` der
Fall.
