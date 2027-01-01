#!/bin/bash
# =============================================================================
# Fertige Images laden statt bauen (J70, 01.01.2027)
# =============================================================================
# Das Release legt die eigenen Images fuer amd64 als Dateien neben das Artefakt,
# und `arasul-images.txt` im Artefakt nennt jede mit Pruefsumme und Digest
# (`scripts/deploy/images-bauen.sh`, Aufbau in docs/ops/AUSLIEFERUNG.md). Hier
# holt das Geraet sie. Was sich nicht laden laesst, baut der Aufrufer wie bisher.
#
# DATEIEN UND KEINE REGISTRY: sie liegen dort, wo das Artefakt liegt, und ziehen
# mit ihm um. Die Adresse steht im Artefakt; `ARASUL_IMAGES_QUELLE` (Adresse oder
# Ordner) geht ihr vor, etwa fuer ein Geraet ohne Internet.
#
# ZWEI NAMEN JE IMAGE. Gestartet wird `<projekt>-<dienst>:latest`, wie nach einem
# Bau. `<projekt>-<dienst>:<fassung>` bleibt daneben liegen: der Weg zurueck auf
# die vorige Fassung findet ihre Images und laedt nichts.
#
# GEBAUT WIRD WEITER: auf jeder Architektur, die die Liste nicht nennt, in einem
# Git-Verzeichnis (dort kann der Quellstand ein anderer sein als der des Release)
# und mit `ARASUL_SELBST_BAUEN=ja` (wer die Quellen am Geraet geaendert hat).
# Die KI-Dienste baut immer das Geraet, sie haengen an seiner Grafikkarte.
#
# Diese Datei wird mit `source` geladen und setzt selbst keine Shell-Optionen.
# Der Aufrufer bringt log_info, log_success und log_warning mit.
# =============================================================================

FERTIGE_IMAGES_LISTE='arasul-images.txt'
SELBST_BAUEN_VERMERK='.selbst-bauen'

# Jeder Dienst mit `build:` und ohne Profil. `scripts/test/dienste.py` haelt die
# Liste am Compose; Bootstrap und Release nehmen beide diese.
EIGENE_DIENSTE='metrics-collector dashboard-backend dashboard-frontend egress-proxy document-indexer self-healing-agent backup-service'

# Ergebnis von `fertige_images_laden`, je durch Leerzeichen getrennt.
IMAGES_GELADEN=''
IMAGES_ZU_BAUEN=''
# Die Fassung, deren Images bis dahin gestartet wurden; leer, wenn unbekannt.
IMAGES_VORIGE=''

_images_projekt() { printf '%s\n' "${COMPOSE_PROJECT_NAME:-arasul-platform}"; }

images_architektur() {
  case "$(uname -m)" in
    x86_64|amd64) echo amd64 ;;
    aarch64|arm64) echo arm64 ;;
    *) uname -m ;;
  esac
}

# Liegt unter diesem Namen genau das genannte Image? Docker nennt als Id je nach
# Speicherart den Digest der Konfiguration oder den des Manifests.
_image_ist() { # <name> <config-digest> <manifest-digest>
  local id
  id="$(docker image inspect --format '{{.Id}}' "$1" 2>/dev/null || true)"
  [ -n "$id" ] || return 1
  [ "$id" = "$2" ] || [ "$id" = "$3" ]
}

_image_summe() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1
}

# Ein Image holen, pruefen, laden. Rueckgabe 1: nicht zu bekommen (die Quelle),
# 2: bekommen, aber nicht das richtige.
_image_holen() { # <adresse> <datei> <sha256> <name> <config> <manifest>
  curl -fsSL --retry 2 --retry-delay 3 --connect-timeout 15 --speed-limit 10000 --speed-time 60 \
    -o "$2" "$1" 2>/dev/null || return 1
  [ "$(_image_summe "$2")" = "$3" ] || return 2
  docker load -q -i "$2" >/dev/null 2>&1 || return 2
  _image_ist "$4" "$5" "$6" || return 2
}

# Setzt IMAGES_GELADEN und IMAGES_ZU_BAUEN. Rueckgabe immer 0: dass etwas nicht
# zu laden war, ist kein Fehler, sondern der Anlass zu bauen.
fertige_images_laden() { # <wurzel> <dienst>...
  local wurzel="$1" liste fassung quelle art ordner dienst satz name
  local groesse summe config manifest datei hier grund rc fehlversuche=0 start=$SECONDS mb=0
  shift
  IMAGES_GELADEN=''
  IMAGES_ZU_BAUEN="$*"
  liste="${wurzel}/${FERTIGE_IMAGES_LISTE}"
  art="$(images_architektur)"

  [ -f "$liste" ] || return 0
  # Die Wahl gilt fuer diesen Ordner, bis jemand sie mit `nein` zuruecknimmt:
  # sonst ersetzte das naechste `./arasul update` geaenderte Quellen still durch
  # das Image des Release. Die naechste Fassung bringt einen neuen Ordner mit.
  case "${ARASUL_SELBST_BAUEN:-}" in
    ja) : > "${wurzel}/${SELBST_BAUEN_VERMERK}" ;;
    nein) rm -f "${wurzel}/${SELBST_BAUEN_VERMERK}" ;;
  esac
  if [ -e "${wurzel}/${SELBST_BAUEN_VERMERK}" ]; then
    log_info "Fertige Images: abgewaehlt (ARASUL_SELBST_BAUEN=ja), dieses Geraet baut selbst"
    return 0
  fi
  if [ -e "${wurzel}/.git" ]; then return 0; fi
  if ! grep -q "^image ${art} " "$liste"; then
    log_info "Fertige Images: fuer ${art} gibt es keine, dieses Geraet baut selbst"
    return 0
  fi

  fassung="$(sed -n 's/^fassung //p' "$liste")"
  quelle="${ARASUL_IMAGES_QUELLE:-$(sed -n 's/^quelle //p' "$liste")}"
  case "$quelle" in /*) quelle="file://${quelle}" ;; esac
  quelle="${quelle%/}"

  # Das Etikett setzt `images-bauen.sh`; ein am Geraet gebautes Image hat keines.
  IMAGES_VORIGE="$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.version"}}' \
    "$(_images_projekt)-dashboard-backend:latest" 2>/dev/null || true)"
  if [ "$IMAGES_VORIGE" = "$fassung" ]; then IMAGES_VORIGE=''; fi

  # Auf der Platte von Arasul und nicht in /tmp: das ist oft klein und im
  # Arbeitsspeicher. Ein abgebrochener Lauf hat vielleicht etwas liegen lassen.
  rm -rf "${wurzel}"/.images.??????
  ordner="$(mktemp -d "${wurzel}/.images.XXXXXX")" || return 0
  IMAGES_ZU_BAUEN=''
  for dienst in "$@"; do
    satz="$(awk -v a="$art" -v d="$dienst" '$1 == "image" && $2 == a && $3 == d && !n { print $4, $5, $6, $7, $8; n = 1 }' "$liste")"
    read -r groesse summe config manifest datei <<<"$satz"
    name="arasul-platform-${dienst}:${fassung}"
    hier="geladen"
    grund=''
    if [ -z "$datei" ]; then
      grund="das Release nennt keines"
    elif _image_ist "$name" "$config" "$manifest"; then
      hier="schon da"
    elif [ "$fehlversuche" -ge 2 ]; then
      # Zweimal hintereinander nichts bekommen: die Quelle ist weg, und fuenf
      # weitere Zeitgrenzen abzuwarten hilft niemandem.
      grund="die Quelle antwortet nicht"
    else
      # `|| rc=$?`: der Bootstrap laeuft unter `set -e`.
      rc=0
      _image_holen "${quelle}/${datei}" "${ordner}/image" "$summe" "$name" "$config" "$manifest" || rc=$?
      case $rc in
        0) fehlversuche=0; mb=$((mb + groesse / 1000000)) ;;
        1) fehlversuche=$((fehlversuche + 1)); grund="nicht zu laden" ;;
        *) fehlversuche=0; grund="Pruefsumme oder Digest stimmt nicht, verworfen" ;;
      esac
      rm -f "${ordner}/image"
    fi
    if [ -z "$grund" ] && docker tag "$name" "$(_images_projekt)-${dienst}:latest" >/dev/null 2>&1; then
      IMAGES_GELADEN="${IMAGES_GELADEN:+$IMAGES_GELADEN }${dienst}"
      log_info "  ${dienst}: ${hier}"
    else
      IMAGES_ZU_BAUEN="${IMAGES_ZU_BAUEN:+$IMAGES_ZU_BAUEN }${dienst}"
      log_warning "  ${dienst}: ${grund:-nicht zu benennen}, wird hier gebaut"
    fi
  done
  rm -rf "$ordner"
  if [ -n "$IMAGES_GELADEN" ]; then
    log_success "Fertige Images der Fassung ${fassung}: $(wc -w <<<"$IMAGES_GELADEN" | tr -d ' ') von $# bereit (${mb} MB geladen, $((SECONDS - start)) s)"
  fi
  return 0
}

# Nach einer gelungenen Installation: diese Fassung und die, die davor lief,
# behalten ihre Images, alle anderen verlieren sie. Ohne das behielte ein Geraet
# die Images jeder Fassung, die es je hatte: sie tragen einen Namen, `docker image
# prune` laesst sie stehen. Ist nicht klar, welche davor lief, bleibt alles.
fertige_images_aufraeumen() { # <wurzel>
  local fassung marke dienst
  [ -f "$1/${FERTIGE_IMAGES_LISTE}" ] && [ -n "$IMAGES_VORIGE" ] || return 0
  fassung="$(sed -n 's/^fassung //p' "$1/${FERTIGE_IMAGES_LISTE}")"
  docker image inspect "arasul-platform-dashboard-backend:${IMAGES_VORIGE}" >/dev/null 2>&1 || return 0
  for dienst in $EIGENE_DIENSTE; do
    for marke in $(docker images --format '{{.Tag}}' "arasul-platform-${dienst}" 2>/dev/null || true); do
      case "$marke" in latest|rollback|'<none>'|"$fassung"|"$IMAGES_VORIGE") ;;
        *) docker rmi "arasul-platform-${dienst}:${marke}" >/dev/null 2>&1 || true ;;
      esac
    done
  done
}

# Die Images einer Fassung, die sich nicht einspielen liess.
fertige_images_entfernen() { # <fassung>
  local dienst
  for dienst in $EIGENE_DIENSTE; do
    docker rmi "arasul-platform-${dienst}:$1" >/dev/null 2>&1 || true
  done
}
