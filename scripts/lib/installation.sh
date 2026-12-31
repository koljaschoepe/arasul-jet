#!/bin/bash
# =============================================================================
# Wo dieses Geraet steht (Auftrag `artefakt-aktualisiert-nicht`, 29.08.2026)
# =============================================================================
# Aufruf: source "${SCRIPT_DIR}/../lib/installation.sh"
#
# DIE WURZEL, aus der zwei Fehler wachsen: ein Geraet hat sein PROGRAMM und
# seinen ZUSTAND im selben Verzeichnis, und jedes Artefakt bringt ein neues
# Verzeichnis mit. Wer nicht weiss, wo der Zustand liegt, raet -- und beide
# Wege auf dieses Geraet haben geraten:
#
#   * Der Kundenweg. `install.sh` kannte nur sein eigenes Verzeichnis. Fand es
#     dort keine `.env`, erzeugte `interactive_setup.sh` BEDINGUNGSLOS neue
#     Geheimnisse, waehrend der feste Projektname (`arasul-platform`) dieselben
#     Volumes uebernahm. Am Orin am 28.08.2026 nachgerechnet: `POSTGRES_PASSWORD`
#     alt `4b5ff99ff49e` gegen frisch `7a8ecc928624`. Ergebnis: alte Datenbank,
#     neues Passwort -- und Geraete-CA, `data/apps`, Flows und Sicherungen
#     blieben im alten Ordner liegen. Eine halbe Migration, schlimmer als
#     beides Ganze.
#   * der Entwicklungsweg des Inhabers. `deploy.yml` trug `/home/arasul/arasul/arasul-jet`
#     fest im Workflow, der Live-Stapel lief aber aus `/home/arasul/arasul-0.4.0`.
#     Seit der Installation durch das Kit fehlten dem Checkout die Geheimnisse,
#     `docker compose up` brach ab, und seit dem 29.08.2026 kam nichts mehr
#     automatisch auf das Geraet (Lauf 33221221851).
#
# DIE ANTWORT IST EINE FRAGE STATT EINER ANNAHME: wo das Geraet steht, sagt
# Docker. Jeder Container eines Compose-Projekts traegt das Etikett
# `com.docker.compose.project.working_dir`, und das ist das Verzeichnis, aus
# dem der laufende Stapel wirklich kommt -- nicht das, von dem jemand es
# glaubt. `docker compose ps` ist die Wahrheit, auch fuer diese Frage.
#
# Zweite Quelle ist ein Zeiger, den `install.sh` schreibt. Er hilft, solange
# kein Container laeuft (frisch heruntergefahren, Werksreset, Pruefung ohne
# Stapel). Er ist NICHT die erste Quelle: eine Datei sagt, was zuletzt
# installiert wurde, ein laufender Container sagt, was laeuft.
# =============================================================================

# Der Projektname steht in docker-compose.yml und ist fest. Genau deshalb
# uebernimmt ein zweites Verzeichnis dieselben Volumes -- die Eigenschaft, die
# das Update ueberhaupt erst gefaehrlich macht.
ARASUL_PROJEKT="${ARASUL_PROJEKT:-arasul-platform}"

# Der Zeiger. Unter `$HOME`, weil die Installation als gewoehnlicher Benutzer
# laeuft und `/etc` sudo braeuchte -- das haben wir bei der Erstinstallation
# nicht immer (install.sh kommt ohne sudo aus).
ARASUL_ZEIGER="${ARASUL_ZEIGER:-${HOME:-/tmp}/.arasul/installation}"

# -----------------------------------------------------------------------------
# Was zum Geraet gehoert und nicht zum Programm
# -----------------------------------------------------------------------------
# DIESE LISTE IST DIE DES WERKSRESETS, RUECKWAERTS GELESEN. `factory-reset.sh`
# loescht genau diese Pfade, um aus einem benutzten Geraet ein leeres zu
# machen; eine Uebernahme traegt genau dieselben Pfade mit, um aus einem neuen
# Artefakt dasselbe Geraet zu machen. Zwei Listen, ein Begriff von "Zustand" --
# `scripts/test/zustand.py` haelt sie aneinander, damit die naechste
# Zustandsablage nicht in genau einer der beiden fehlt.
#
# `cache/` steht mit drin, obwohl es wegwerfbar ist: eine Ausnahme muesste man
# erklaeren und bei jeder Aenderung neu pruefen, und sie spart nichts.
ARASUL_ZUSTAND=(
  '.env'
  'config/device'
  'config/traefik/certs'
  'config/ssh'
  'config/secrets'
  'config/.traefik-credentials'
  'data'
  'logs'
  'cache'
  'updates'
)

# Der Merkzettel im abgegebenen Verzeichnis. `arasul` liest ihn und weigert
# sich dort zu starten -- ein `docker compose up` im leergeraeumten Ordner
# laesst Docker jede fehlende Bind-Quelle neu und leer anlegen, und das Geraet
# stuende ohne Apps, ohne Zertifikat und ohne Sicherungen da.
ARASUL_ABGEGEBEN='ABGEGEBEN.txt'

# -----------------------------------------------------------------------------
# Wo steht das Geraet?
# -----------------------------------------------------------------------------
# Alle drei Funktionen geben IMMER 0 zurueck und drucken im Zweifel nichts.
# Eine Rueckgabe ungleich 0 waere in `x="$(installation_finden)"` unter `set -e`
# das stille Ende des Aufrufers (scripts/test/stiller-tod.py kennt den Fall) --
# dieselbe Regel wie in `scripts/lib/fassung.sh`.

# Das Arbeitsverzeichnis des laufenden Stapels, aus Dockers eigenen Etiketten.
# Erst die LAUFENDEN Container, dann alle: ein gestoppter Container aus einem
# frueheren Verzeichnis darf einen laufenden nicht ueberstimmen.
installation_aus_docker() {
  command -v docker >/dev/null 2>&1 || { printf '%s\n' ''; return 0; }

  local schalter roh haeufigster=''
  for schalter in '' '-a'; do
    # shellcheck disable=SC2086
    roh="$(docker ps $schalter \
      --filter "label=com.docker.compose.project=${ARASUL_PROJEKT}" \
      --format '{{.Label "com.docker.compose.project.working_dir"}}' 2>/dev/null || true)"
    [ -n "$roh" ] || continue
    # Der haeufigste nicht-leere Wert. Nach einem Wechsel, bei dem ein
    # Container nicht neu angelegt wurde, stehen hier zwei Verzeichnisse --
    # genau der Fall, den das Update mit einem `down` verhindert
    # (docs/ops/AUSLIEFERUNG.md, `docker-proxy` am 28.08.2026).
    haeufigster="$(printf '%s\n' "$roh" | grep -v '^$' | sort | uniq -c | sort -rn | sed -n '1s/^ *[0-9]* *//p' || true)"
    if [ -n "$haeufigster" ]; then
      break
    fi
  done

  printf '%s\n' "${haeufigster:-}"
}

# Was zuletzt installiert wurde. Nur, wenn es das Verzeichnis noch gibt: ein
# Zeiger auf einen geloeschten Ordner ist keine Auskunft, sondern eine Falle.
installation_aus_zeiger() {
  [ -f "$ARASUL_ZEIGER" ] || { printf '%s\n' ''; return 0; }
  local pfad
  pfad="$(sed -n '1p' "$ARASUL_ZEIGER" 2>/dev/null || true)"
  if [ -n "$pfad" ] && [ -d "$pfad" ]; then
    printf '%s\n' "$pfad"
    return 0
  fi
  printf '%s\n' ''
}

# Die eine Antwort. Reihenfolge: was von Hand gesagt wurde, dann was laeuft,
# dann was zuletzt installiert wurde.
installation_finden() {
  if [ -n "${ARASUL_INSTALLATION:-}" ] && [ -d "${ARASUL_INSTALLATION}" ]; then
    printf '%s\n' "$ARASUL_INSTALLATION"
    return 0
  fi

  local aus_docker aus_zeiger
  aus_docker="$(installation_aus_docker)"
  if [ -n "$aus_docker" ] && [ -d "$aus_docker" ]; then
    printf '%s\n' "$aus_docker"
    return 0
  fi

  aus_zeiger="$(installation_aus_zeiger)"
  printf '%s\n' "${aus_zeiger:-}"
}

installation_merken() {
  local pfad="$1"
  mkdir -p "$(dirname "$ARASUL_ZEIGER")" 2>/dev/null || return 0
  printf '%s\n' "$pfad" > "$ARASUL_ZEIGER" 2>/dev/null || return 0
  chmod 600 "$ARASUL_ZEIGER" 2>/dev/null || true
  return 0
}

# -----------------------------------------------------------------------------
# Welche Volumes Modelle sind und keine Daten
# -----------------------------------------------------------------------------
# EINE LISTE FUER ZWEI LESER. Der Werksreset (`scripts/setup/factory-reset.sh`)
# sichert genau diese Volumes vor dem Aufraeumen und legt sie danach zurueck --
# ein neu aufgesetztes Geraet soll nicht 30 GB Modelle neu laden. Der Installer
# muss dieselben Volumes danach als das erkennen, was sie sind: Gewichte ohne
# Kundendaten, keine Spur eines Geraets. Bis J35 hatte nur der Reset die Liste,
# und `zustand_vorhanden` zaehlte die zurueckgelegten Modelle als Datenbank
# eines fremden Geraets: der Installer brach auf dem frisch zurueckgesetzten
# Orin mit "Zustand ohne Zuhause" ab (Durchlauf 3, 26.09.2026). Deshalb stehen
# beide Funktionen HIER, und der Reset liest sie von hier
# (`scripts/test/zustand.py` haelt fest, dass er keine eigene fuehrt).
#
# Gesucht wird am Namen des Volumes selbst, mit oder ohne Projekt davor: der
# Projektname stand frueher auf dem Verzeichnisnamen, heute auf
# `arasul-platform` (docker-compose.yml), und die Volumes aus der Zeit davor
# heissen `arasul-jet_arasul-postgres` statt `arasul-platform_arasul-postgres`.
ARASUL_MODELL_VOLUMES='(arasul-llm-models|arasul-embeddings-models)$'

arasul_volumes() {
  docker volume ls --format '{{.Name}}' 2>/dev/null | grep -E '(^|_)arasul-[a-z0-9-]+$' || true
}

modell_volumes() {
  arasul_volumes | grep -E "$ARASUL_MODELL_VOLUMES" || true
}

# Die Volumes dieses Projekts, die ein Geraet ausmachen: alle ausser den
# Modellen. Leer, wenn es keine gibt.
zustand_volumes() {
  command -v docker >/dev/null 2>&1 || return 0
  docker volume ls -q --filter "name=^${ARASUL_PROJEKT}_" 2>/dev/null \
    | grep -vE "$ARASUL_MODELL_VOLUMES" || true
}

# Gibt es auf diesem Rechner schon einen Zustand dieses Projekts? Gefragt wird
# nach den Volumes, nicht nach Containern: Container kommen und gehen, ein
# Volume ist die Datenbank. Genau dieses Volume hat die halbe Migration
# ermoeglicht -- `arasul-platform_arasul-postgres` blieb liegen, waehrend das
# Passwort daneben neu erzeugt wurde. Die Modelle zaehlen nicht (siehe oben).
zustand_vorhanden() {
  command -v docker >/dev/null 2>&1 || return 1
  [ -n "$(zustand_volumes)" ]
}

# -----------------------------------------------------------------------------
# Eine Erstinstallation, die nicht fertig wurde (J72, 31.12.2026)
# -----------------------------------------------------------------------------
# Bis 0.12.0 hielt `install.sh` jeden Ordner mit `.env` fuer ein laufendes
# Geraet. Brach die erste Installation danach ab, war der zweite Lauf eine
# "Aktualisierung", und die haertet nicht nach: ein Server im Internet stand ohne
# Firewall und fail2ban da.
#
# `install.sh` legt deshalb vor der `.env` diesen Zettel ab, der Bootstrap nimmt
# ihn weg, wenn alles durch ist. Er liegt unter `config/device` und zieht damit in
# den naechsten Fassungsordner um: oft bringt erst eine neuere Fassung die
# Reparatur. Nach sieben Tagen gilt er nicht mehr. Wer ein Geraet mit rotem
# Rauchtest so lange benutzt, hat ein Geraet, und dem legt kein Update ungefragt
# SSH um (der Vorfall vom 26.09.2026).
ARASUL_ERSTINSTALLATION='config/device/erstinstallation-offen'

erstinstallation_beginnen() { # <ordner>
  mkdir -p "$1/config/device" && : > "$1/${ARASUL_ERSTINSTALLATION}"
}
erstinstallation_fertig() { rm -f "$1/${ARASUL_ERSTINSTALLATION}"; }

erstinstallation_offen() { # <ordner>
  local ordner="$1" passwort
  [ -f "${ordner}/.env" ] || return 1
  if [ -n "$(find "${ordner}/${ARASUL_ERSTINSTALLATION}" -mtime -7 2>/dev/null)" ]; then return 0; fi
  [ ! -e "${ordner}/${ARASUL_ERSTINSTALLATION}" ] || return 1
  # Ohne Zettel: eine Fassung bis 0.12.0 brach ab. Sicher ist das nur, wenn das
  # Startpasswort noch im Klartext da steht UND es nie eine Datenbank gab.
  passwort="$(sed -n 's/^ADMIN_PASSWORD=//p' "${ordner}/.env" 2>/dev/null | sed -n '$p')"
  case "$passwort" in ''|*REDACTED_AFTER_BOOTSTRAP*) return 1 ;; esac
  ! zustand_vorhanden
}

# -----------------------------------------------------------------------------
# Die Uebernahme
# -----------------------------------------------------------------------------
# Der Zustand ZIEHT UM, er wird nicht kopiert. Zwei Kopien desselben Geraets
# sind genau die Zweideutigkeit, gegen die dieser ganze Weg gebaut ist: danach
# koennte niemand mehr sagen, welche die echte ist, und ein `docker compose up`
# im falschen Ordner faehrt die halbe.
#
# Ein `mv` innerhalb eines Dateisystems ist ein `rename`: es kostet nichts,
# auch bei 40 GB Modellen, und die Bind-Mounts der LAUFENDEN Container haengen
# am Inode und laufen unbeirrt weiter. Deshalb darf der Umzug vor dem
# Abschalten passieren -- der alte Stapel merkt nichts davon. Liegen die
# Verzeichnisse auf verschiedenen Dateisystemen, faellt es auf Kopieren zurueck
# und loescht die Quelle erst nach dem Gelingen.
#
# UMGEZOGEN WIRD EINTRAG FUER EINTRAG, nicht Ordner fuer Ordner. Der Grund ist
# `config/secrets/`: das Artefakt bringt darin `README.md` und `.example/` mit,
# also GIBT es den Ordner im Zielverzeichnis schon, waehrend die Geheimnisse
# daneben im alten liegen. Wer nur auf die Existenz des Ordners sieht, meldet
# dort einen Zusammenstoss, den es nicht gibt (29.08.2026, erster Lauf dieser
# Abnahme).
#
# UND WO EINE DATEI WIRKLICH ZWEIMAL DA IST, GEWINNT DIE DES ARTEFAKTS. Das
# Zielverzeichnis ist ein frisch ausgepacktes Artefakt -- das prueft der
# Aufrufer, bevor er hier hereingeht --, also ist alles darin PROGRAMM und
# nichts davon Zustand. `config/secrets/README.md` gibt es in beiden, und die
# neue Fassung ist die richtige. Die alte wird nicht geloescht, sondern bleibt
# liegen: sie ist Programm, sie wird mit dem alten Ordner weggeworfen, und
# nichts zu loeschen ist immer die kleinere Behauptung.
_umzug_stehen=0

_umzug_eintrag() {
  local quelle="$1" ziel="$2"
  [ -e "$quelle" ] || return 0

  if [ ! -e "$ziel" ]; then
    mkdir -p "$(dirname "$ziel")"
    if mv "$quelle" "$ziel" 2>/dev/null; then
      return 0
    fi
    # Anderes Dateisystem: kopieren, und die Quelle erst nach dem Gelingen weg.
    if cp -a "$quelle" "$ziel" 2>/dev/null && rm -rf "$quelle"; then
      return 0
    fi
    echo "Konnte ${quelle} nicht nach ${ziel} bringen." >&2
    return 1
  fi

  if [ -d "$quelle" ] && [ -d "$ziel" ]; then
    local eintrag
    for eintrag in "$quelle"/* "$quelle"/.[!.]*; do
      [ -e "$eintrag" ] || continue
      _umzug_eintrag "$eintrag" "${ziel}/$(basename "$eintrag")" || return 1
    done
    return 0
  fi

  # Zweimal dieselbe Datei: die des Artefakts steht schon am Ziel und bleibt.
  _umzug_stehen=$((_umzug_stehen + 1))
  return 0
}

# Rueckgabe auf stdout: "<umgezogene Pfade> <stehengelassene Dateien>".
zustand_umziehen() {
  local alt="$1" neu="$2"
  local pfad bewegt=0

  _umzug_stehen=0
  for pfad in "${ARASUL_ZUSTAND[@]}"; do
    [ -e "${alt}/${pfad}" ] || continue
    _umzug_eintrag "${alt}/${pfad}" "${neu}/${pfad}" || return 1
    bewegt=$((bewegt + 1))
  done

  printf '%s %s\n' "$bewegt" "$_umzug_stehen"
  return 0
}


# Der Merkzettel im abgegebenen Verzeichnis. `arasul` liest ihn und weigert
# sich dort zu starten -- ein `docker compose up` im leergeraeumten Ordner
# laesst Docker jede fehlende Bind-Quelle neu und leer anlegen, und das Geraet
# stuende ohne Apps, ohne Zertifikat und ohne Sicherungen da.
abgabe_vermerken() {
  local alt="$1" neu="$2"
  cat > "${alt}/${ARASUL_ABGEGEBEN}" <<VERMERK 2>/dev/null || true
Dieses Verzeichnis ist nicht mehr das Geraet.

Am $(date '+%d.%m.%Y %H:%M') ist der Zustand dieses Geraets -- Geheimnisse,
Geraete-CA, Datenbankzugang, Apps, Flows, Sicherungen, Protokolle -- nach

    ${neu}

umgezogen. Hier stehen nur noch die Programmdateien der alten Fassung.

NICHT hier starten. Ein \`docker compose up\` in diesem Verzeichnis laesst
Docker jede fehlende Bind-Quelle leer anlegen; das Geraet stuende danach ohne
Apps, ohne Zertifikat und ohne Sicherungen da, waehrend die Datenbank im
gemeinsamen Volume weiterlebt. \`./arasul\` weigert sich hier deshalb.

Weiter geht es in ${neu}.
Wegwerfen darf man dieses Verzeichnis, sobald die neue Fassung laeuft.
VERMERK
  return 0
}
