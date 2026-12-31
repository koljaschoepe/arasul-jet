#!/bin/bash
# =============================================================================
# Kein Update nimmt einem Geraet seine KI-Dienste (J66, 31.12.2026)
# =============================================================================
# `llm-service` und `embedding-service` tragen das Profil `lokale-ki`. Ein Geraet
# von frueher nennt es in seiner `.env` nicht; ohne das Nachtragen fuehre das
# naechste `docker compose up -d` beide nicht mehr, und niemand haette sie
# abgewaehlt. Gemessen wird mit einer Attrappe von `docker`, die sich benimmt wie
# Compose: ein Dienst mit Profil laeuft nach einem `up` ueber den ganzen Stapel
# nur, wenn die `.env` in DIESEM Augenblick sein Profil nennt.
#
#   1. Die Regeln selbst (scripts/lib/lokale-ki.sh) an `.env`-Dateien, wie sie auf
#      Geraeten stehen: ohne Zeile, leer, mit anderen Profilen, abgewaehlt.
#   2. `deploy-local.sh`, ganz durchgelaufen, mit einer `.env` ohne Profil.
#   3. `ordered-startup.sh` (der Start nach einem Stromausfall), ebenso.
#   4. Die Gegenprobe: dasselbe Deploy-Skript OHNE das Nachtragen wird rot.
#
# Der Kundenweg (Artefakt ueber Artefakt) steht in `aktualisierung-abnahme.sh`.
#
# Aufruf: bash scripts/test/lokale-ki-bleibt.sh
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
unset COMPOSE_PROFILES ARASUL_LOKALE_KI
FEHLER=0

gleich() { # name erwartet bekommen
  if [ "$2" = "$3" ]; then
    printf '   ok    %s\n' "$1"
  else
    printf '   FEHLT %s\n      erwartet: %s\n      bekommen: %s\n' "$1" "$2" "$3"
    FEHLER=1
  fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }

# shellcheck source=scripts/lib/lokale-ki.sh
source "$WURZEL/scripts/lib/lokale-ki.sh"

echo "-> 1. Die Regeln an einer .env"
E="$TMP/env"
zeile() { sed -n "s/^$1=//p" "$E" | tr '\n' '|'; }
nachtragen() { # inhalt -> beide Werte nach dem Nachtragen
  printf '%b' "$1" > "$E"
  lokale_ki_nachtragen "$E" >/dev/null
  printf '%s%s' "$(zeile COMPOSE_PROFILES)" "$(zeile ARASUL_LOKALE_KI)"
}
gleich "ohne Zeile: Profil kommt dazu" 'lokale-ki|ja|' "$(nachtragen 'A=1\n')"
gleich "leere Zeile: Profil kommt dazu" 'lokale-ki|ja|' "$(nachtragen 'COMPOSE_PROFILES=\n')"
gleich "vorhandene Profile bleiben, es wird angehaengt" 'firmenordner,terminal,lokale-ki|ja|' \
  "$(nachtragen 'COMPOSE_PROFILES=firmenordner,terminal\n')"
gleich "Anfuehrungszeichen" 'firmenordner,lokale-ki|ja|' "$(nachtragen 'COMPOSE_PROFILES="firmenordner"\n')"
gleich "doppelte Zeile: die letzte gilt, beide stimmen danach" 'terminal,lokale-ki|terminal,lokale-ki|ja|' \
  "$(nachtragen 'COMPOSE_PROFILES=firmenordner\nCOMPOSE_PROFILES=terminal\n')"
gleich "abgewaehlt bleibt abgewaehlt" 'firmenordner|nein|' \
  "$(nachtragen 'COMPOSE_PROFILES=firmenordner\nARASUL_LOKALE_KI=nein\n')"
gleich "gewaehlt, Profil verloren: es kommt zurueck" 'firmenordner,lokale-ki|ja|' \
  "$(nachtragen 'COMPOSE_PROFILES=firmenordner\nARASUL_LOKALE_KI=ja\n')"
gleich "zweimal nachtragen aendert nichts" 'lokale-ki|ja|' \
  "$(nachtragen 'COMPOSE_PROFILES=lokale-ki\nARASUL_LOKALE_KI=ja\n')"
nachtragen 'A=1' >/dev/null
gleich "Datei ohne Zeilenende: die letzte Zeile bleibt heil" '1|' "$(zeile A)"

printf 'COMPOSE_PROFILES=firmenordner\nARASUL_LOKALE_KI=nein\n' > "$E"
gleich "ki_dienste: abgewaehlt nennt keinen" '' "$(ki_dienste "$E")"
gleich "ohne_abgewaehlte streicht genau die KI-Dienste" 'dashboard-backend document-indexer' \
  "$(ohne_abgewaehlte "$E" dashboard-backend llm-service document-indexer embedding-service)"
lokale_ki_setzen "$E" ja
gleich "wieder gewaehlt: beide Dienste" 'llm-service embedding-service' "$(ki_dienste "$E")"
lokale_ki_setzen "$E" nein
gleich "abwaehlen nimmt nur das eine Profil" 'firmenordner|' "$(zeile COMPOSE_PROFILES)"
gleich "die Umgebung schlaegt die .env, wie bei Compose" ja \
  "$(COMPOSE_PROFILES=lokale-ki; export COMPOSE_PROFILES; ja lokale_ki_an "$E")"
if [ "$(id -u)" -ne 0 ]; then
  printf 'A=1\n' > "$E"; chmod 400 "$E"
  gleich "nicht schreibbar: Rueckgabe 1, kein Schweigen" nein "$(ja lokale_ki_nachtragen "$E")"
  chmod 600 "$E"
fi

echo "-> 1b. Die Wahl bei der Erstinstallation"
keine_gpu() { gpu_vorhanden() { return 1; }; }
mit_gpu() { gpu_vorhanden() { return 0; }; }
gleich "Schalter nein" nein "$(lokale_ki_entscheiden nein </dev/null)"
gleich "Schalter ja, auch ohne Grafikkarte" ja "$(keine_gpu; lokale_ki_entscheiden ja </dev/null)"
gleich "ohne Tastatur, mit Grafikkarte: ja" ja "$(mit_gpu; lokale_ki_entscheiden '' </dev/null)"
aus="$(keine_gpu; lokale_ki_entscheiden '' </dev/null 2>&1)"; rc=$?
gleich "ohne Tastatur, ohne Grafikkarte: Abbruch" 1 "$rc"
gleich "  und der Satz nennt den Schalter" ja "$(ja grep -q -- '--ohne-lokale-ki' <<<"$aus")"

# --- Die Attrappe -------------------------------------------------------------
mkdir -p "$TMP/bin"
cat > "$TMP/bin/docker" <<'DOCKER'
#!/bin/bash
# LAEUFT: eine Datei mit den laufenden Diensten. PROTOKOLL: jeder Compose-Aufruf.
kern='postgres-db dashboard-backend dashboard-frontend egress-proxy reverse-proxy metrics-collector self-healing-agent backup-service document-indexer'
ki='llm-service embedding-service'
if [ "$1" = compose ]; then
  shift
  [ "${1:-}" = -p ] && shift 2
  befehl="$1"; shift
  profile="${COMPOSE_PROFILES-$(sed -n 's/^COMPOSE_PROFILES=//p' .env | tail -1)}"
  echo "$befehl $* [profile=$profile]" >> "$PROTOKOLL"
  aktiv="$kern"
  case ",$profile," in *,lokale-ki,*) aktiv="$kern $ki" ;; esac
  case "$befehl" in
    config) printf '%s\n' $aktiv ;;
    ps) for a in "$@"; do :; done; grep -qx "$a" "$LAEUFT" && echo "$a" ;;
    up)
      genannt=''
      for a in "$@"; do case "$a" in -*) ;; *) genannt="$genannt $a" ;; esac; done
      if [ -n "$genannt" ]; then
        printf '%s\n' $genannt >> "$LAEUFT"
      else
        printf '%s\n' $aktiv > "$LAEUFT"
      fi ;;
  esac
  exit 0
fi
case "$1" in
  inspect)
    name=''; for a in "$@"; do case "$a" in *[a-z]-[a-z]*) case "$a" in *' '*|*'{'*|-*) ;; *) name="$a" ;; esac ;; esac; done
    grep -qx "$name" "$LAEUFT" || { echo "No such object: $name" >&2; exit 1; }
    case "$*" in
      *Mounts*) echo "" ;;
      *'.State.Health}}'*) echo healthy ;;
      *) echo running ;;
    esac ;;
  exec)
    case "$*" in
      *information_schema*) echo public ;;
      *'success = true'*) echo 1 ;;
      *pg_dump*) echo '-- dump' ;;
    esac ;;
esac
exit 0
DOCKER
chmod +x "$TMP/bin/docker"
export PROTOKOLL="$TMP/protokoll" LAEUFT="$TMP/laeuft"
alles_laeuft() {
  : > "$PROTOKOLL"
  printf '%s\n' postgres-db dashboard-backend self-healing-agent llm-service embedding-service > "$LAEUFT"
}
ki_laeuft() { ja bash -c "grep -qx llm-service '$LAEUFT' && grep -qx embedding-service '$LAEUFT'"; }

# --- 2. Der Deploy --------------------------------------------------------------
geraet_bauen() { # <ordner> <env-inhalt>: ein Geraet und daneben ein neuer Commit
  local g="$1"
  rm -rf "$g" "$TMP/work"
  mkdir -p "$TMP/work/scripts/lib" "$TMP/work/scripts/system" "$TMP/work/compose" "$TMP/work/services/postgres/init"
  cp "$WURZEL"/scripts/lib/*.sh "$TMP/work/scripts/lib/"
  printf '#!/bin/bash\necho Einheiten ok\n' > "$TMP/work/scripts/system/einheiten-installieren.sh"
  printf 'SELECT 1;\n' > "$TMP/work/services/postgres/init/001_a.sql"
  printf '.env\ndata/\nlogs/\nconfig/\n' > "$TMP/work/.gitignore"
  echo 'alt' > "$TMP/work/compose/compose.ai.yaml"
  (
    cd "$TMP/work" || exit 1
    git init -q
    git add -A
    git -c user.name=t -c user.email=t@example.invalid -c commit.gpgsign=false commit -qm alt
  )
  VORHER="$(git -C "$TMP/work" rev-parse HEAD)"
  git clone -q "$TMP/work" "$g"
  echo 'profiles: [lokale-ki]' > "$TMP/work/compose/compose.ai.yaml"
  git -C "$TMP/work" -c user.name=t -c user.email=t@example.invalid -c commit.gpgsign=false commit -qam neu
  NACHHER="$(git -C "$TMP/work" rev-parse HEAD)"
  printf '%b' "$2" > "$g/.env"
}
deploye() { # <deploy-skript> <ordner>; Rueckgabe des Skripts
  HOME="$TMP" PATH="$TMP/bin:$PATH" GITHUB_WORKSPACE="$TMP/work" GITHUB_SHA="$NACHHER" \
    GITHUB_EVENT_BEFORE="$VORHER" DEPLOY_DIR="$2" HEALTH_TIMEOUT=5 GITHUB_STEP_SUMMARY=/dev/null \
    "$BASH" "$1" > "$TMP/deploy.log" 2>&1
}

if [ "${BASH_VERSINFO[0]}" -lt 4 ]; then
  echo "-> 2./4. uebersprungen: bash ${BASH_VERSION} kann kein 'declare -A' (deploy-local.sh braucht bash 4+)"
else
  echo "-> 2. deploy-local.sh mit einer .env ohne Profil"
  for vorher in 'A=1\n' 'COMPOSE_PROFILES=firmenordner\n'; do
    alles_laeuft
    geraet_bauen "$TMP/geraet" "$vorher"
    deploye "$WURZEL/scripts/deploy/deploy-local.sh" "$TMP/geraet"; rc=$?
    was="$(printf '%b' "$vorher" | tr '\n' ' ')"
    gleich "[$was] Deploy gruen" 0 "$rc"
    [ "$rc" -eq 0 ] || tail -15 "$TMP/deploy.log"
    gleich "[$was] beide KI-Dienste laufen weiter" ja "$(ki_laeuft)"
    gleich "[$was] kein Compose-Aufruf vor dem Eintrag" '' "$(grep -E '^(up|build|down)' "$PROTOKOLL" | grep -v 'lokale-ki')"
  done
  gleich "firmenordner steht weiter in der .env" 'firmenordner,lokale-ki' \
    "$(sed -n 's/^COMPOSE_PROFILES=//p' "$TMP/geraet/.env")"

  alles_laeuft
  geraet_bauen "$TMP/geraet" 'COMPOSE_PROFILES=\nARASUL_LOKALE_KI=nein\n'
  deploye "$WURZEL/scripts/deploy/deploy-local.sh" "$TMP/geraet"
  gleich "abgewaehlt: der Deploy traegt nichts nach" '' "$(sed -n 's/^COMPOSE_PROFILES=//p' "$TMP/geraet/.env")"
  gleich "abgewaehlt: kein Aufruf nennt einen KI-Dienst" nein "$(ja grep -qE 'llm-service|embedding-service' "$PROTOKOLL")"

  echo "-> 4. Gegenprobe: derselbe Deploy ohne das Nachtragen"
  mkdir -p "$TMP/ohne/deploy" && cp -R "$WURZEL/scripts/lib" "$TMP/ohne/lib"
  sed 's/lokale_ki_nachtragen "\$DEPLOY_DIR\/.env"/true/' "$WURZEL/scripts/deploy/deploy-local.sh" > "$TMP/ohne/deploy/deploy-local.sh"
  gleich "die Stelle gibt es noch" nein "$(ja cmp "$WURZEL/scripts/deploy/deploy-local.sh" "$TMP/ohne/deploy/deploy-local.sh")"
  alles_laeuft
  geraet_bauen "$TMP/geraet" 'A=1\n'
  deploye "$TMP/ohne/deploy/deploy-local.sh" "$TMP/geraet"
  gleich "ohne Nachtragen verschwinden die KI-Dienste (der Test misst etwas)" nein "$(ki_laeuft)"
fi

# --- 3. Der Start nach einem Stromausfall ------------------------------------------
echo "-> 3. ordered-startup.sh mit einer .env ohne Profil"
starte() { # <env-inhalt>
  rm -rf "$TMP/start"; mkdir -p "$TMP/start/scripts/system"
  cp -R "$WURZEL/scripts/lib" "$TMP/start/scripts/lib"
  cp "$WURZEL/scripts/system/ordered-startup.sh" "$TMP/start/scripts/system/"
  printf '%b' "$1" > "$TMP/start/.env"
  : > "$PROTOKOLL"; : > "$LAEUFT"
  PATH="$TMP/bin:$PATH" STABILIZE_WAIT=0 PHASE_TIMEOUT=1 \
    "$BASH" "$TMP/start/scripts/system/ordered-startup.sh" --skip-pull > "$TMP/start.log" 2>&1
}
starte 'COMPOSE_PROFILES=terminal\n'; rc=$?
gleich "laeuft durch" 0 "$rc"
[ "$rc" -eq 0 ] || tail -15 "$TMP/start.log"
gleich "beide KI-Dienste laufen" ja "$(ki_laeuft)"
# Die systemd-Einheit laedt die .env als Umgebung, mit dem Wert von VOR dem
# Eintrag; fuer Compose schlaegt sie die Datei.
export COMPOSE_PROFILES=firmenordner
starte 'COMPOSE_PROFILES=firmenordner\n'
unset COMPOSE_PROFILES
gleich "ueber systemd (alter Wert in der Umgebung): beide KI-Dienste laufen" ja "$(ki_laeuft)"
starte 'COMPOSE_PROFILES=\nARASUL_LOKALE_KI=nein\n'; rc=$?
gleich "abgewaehlt: laeuft durch" 0 "$rc"
gleich "abgewaehlt: kein KI-Dienst" nein "$(ki_laeuft)"

if [ "$FEHLER" -eq 0 ]; then
  echo "   Lokale KI bleibt: in Ordnung"
else
  echo "   Lokale KI bleibt: FEHLGESCHLAGEN"
fi
exit "$FEHLER"
