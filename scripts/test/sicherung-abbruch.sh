#!/bin/bash
# =============================================================================
# sicherung-abbruch.sh — nach einem Abbruch bleibt nichts Lesbares (J87)
# =============================================================================
# Ein Zurueckholen legt Firmendaten lesbar in /backups/.zurueck.XXXXXX bereit,
# der Wiederherstellungstest in .drill.XXXXXX. Geprueft mit echtem restic und den
# echten Skripten an Wegwerfordnern, ohne Geraet und ohne Docker:
#
#   1. Ein mit `kill -9` beendetes Zurueckholen laesst den Ordner liegen (sonst
#      pruefte dieser Test nichts), und der naechste Lauf nimmt ihn weg: die
#      Sicherung, auch eine gescheiterte, ein Zurueckholen, der Test.
#   2. GEGENPROBE: waehrend ein Zurueckholen laeuft, raeumen Sicherung und
#      zweites Zurueckholen nichts weg, und das erste wird fertig.
#   3. GEGENPROBE: was anders heisst, ein Verweis und alle Sicherungen bleiben.
#   4. Der Abzug vor einem Deploy ist verschluesselt und entfaellt nach 14 Tagen;
#      vorhandene im Klartext bleiben.
#
# Braucht restic, rsync, jq, openssl, GNU find/stat.
# Aufruf: bash scripts/test/sicherung-abbruch.sh   (mit TEIL=<name> nur ein Teil)
# Jeder Teil hat seinen eigenen Ordner, sie laufen nebeneinander.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DIENST="$WURZEL/services/backup-service"

if [ -z "${TEIL:-}" ]; then
  ablage="$(mktemp -d)"
  rc=0
  pids=()
  teile=(sicherung scheitert zurueckholen drill laeuft deploy)
  for teil in "${teile[@]}"; do
    TEIL="$teil" bash "$0" >"$ablage/$teil" 2>&1 &
    pids+=("$!")
  done
  for pid in "${pids[@]}"; do wait "$pid" || rc=1; done
  for teil in "${teile[@]}"; do cat "$ablage/$teil"; done
  rm -rf "$ablage"
  exit "$rc"
fi

for gnu in findutils coreutils; do
  [ -d "/opt/homebrew/opt/$gnu/libexec/gnubin" ] && PATH="/opt/homebrew/opt/$gnu/libexec/gnubin:$PATH"
done
for werkzeug in restic rsync jq openssl sha256sum timeout; do
  command -v "$werkzeug" >/dev/null 2>&1 || { echo "FEHLT: $werkzeug"; exit 1; }
done

TMP="$(cd "$(mktemp -d)" && pwd -P)"
trap 'rm -rf "$TMP"' EXIT
gruen=0
rot=0
pruefe() {
  if [ "$2" = ja ]; then gruen=$((gruen + 1)); printf 'gruen  %s\n' "$1"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@"; then echo ja; else echo nein; fi; }
gleich() { if [ "$1" = "$2" ]; then echo ja; else echo nein; fi; }

mkdir -p "$TMP/bin" "$TMP/heim"
# Am Mac fehlt flock; dieses sperrt dieselbe Datei ueber denselben Deskriptor.
# Ohne `-w`, wie busybox im Image.
if ! command -v flock >/dev/null 2>&1; then
  cat >"$TMP/bin/flock" <<'PERL'
#!/usr/bin/perl
use Fcntl ':flock';
my $fd = pop @ARGV;
my %a = map { $_ => 1 } @ARGV;
open(my $f, ">&=", $fd) or exit 1;
exit(flock($f, ($a{-s} ? LOCK_SH : LOCK_EX) | ($a{-n} ? LOCK_NB : 0)) ? 0 : 1);
PERL
fi
printf '#!/bin/bash\nprintf -- "-- Attrappe %%0200d\\n-- PostgreSQL database dump complete\\n" 0\n' >"$TMP/bin/pg_dump"
printf '#!/bin/bash\ncase "$*" in *app_datenbanken*|*LIKE*) ;; *-tA*) echo 1 ;; *-c*) ;; *) cat >/dev/null ;; esac\n' >"$TMP/bin/psql"
# Ein rsync, das wartet, solange es $TMP/halt gibt: damit steht ein Zurueckholen
# genau dort, wo der Stand lesbar daliegt.
cat >"$TMP/bin/rsync" <<EOC
#!/bin/bash
touch "$TMP/angekommen"
while [ -e "$TMP/halt" ]; do sleep 0.1; done
exec "$(command -v rsync)" "\$@"
EOC
# docker: pg_dump fuer den Deploy; fuer den Wiederherstellungstest ein Nein.
cat >"$TMP/bin/docker" <<'EOC'
#!/bin/bash
case "$*" in *pg_dump*) exec pg_dump ;; *) exit 1 ;; esac
EOC
chmod +x "$TMP"/bin/*
export PATH="$TMP/bin:$PATH"

B="$TMP/backups"
S="$TMP/schluessel"
F="$TMP/firmenordner/posix/projects/probe"
mkdir -p "$B" "$F" "$TMP/apps/probe" "$TMP/flows"
head -c 20 /dev/urandom | base32 | tr -d '=\n' >"$S"
echo 'Gehaltsliste, Fassung im Stand' >"$F/liste.txt"
echo '{}' >"$TMP/apps/probe/app.json"
sed "s#/backups#$B#g" "$DIENST/backup.sh" >"$TMP/backup.sh"
umgebung() {
  env HOME="$TMP/heim" BACKUP_DIR="$B" BACKUP_ENCRYPT_KEY_FILE="${SCHLUESSEL:-$S}" BACKUP_ENCRYPT=true \
    BACKUP_STAND_CACHE="$TMP/cache" BACKUP_STAND_DB_QUELLE="$TMP/datenbank" BACKUP_STAND_RESERVE_MB=1 \
    STAENDE_SKRIPT="$DIENST/staende.sh" AUSSER_HAUS_SKRIPT=true BACKUP_EXTERN_AN=false BACKUP_EXTERN_ZIEL="$TMP/stick" \
    POSTGRES_HOST=x POSTGRES_USER=x POSTGRES_DB=x POSTGRES_PASSWORD=x POSTGRES_PASSWORD_FILE=/gibt/es/nicht \
    APPS_BACKUP_DIR="$TMP/apps" FLOWS_BACKUP_DIR="$TMP/flows" FIRMENORDNER_BACKUP_DIR="$TMP/firmenordner" \
    CONFIG_BACKUP_DIR="$TMP/konfiguration" "$@"
}
sichere() { umgebung bash "$TMP/backup.sh" >"$TMP/lauf.log" 2>&1; }
zurueck() { umgebung bash "$DIENST/wiederherstellen.sh" --firmenordner-bereich probe >"$TMP/zurueck.log" 2>&1; }
reste() { find "$B" -maxdepth 1 -type d \( -name '.zurueck.??????' -o -name '.drill.??????' \) | wc -l | tr -d ' '; }
lesbar() { grep -rlF 'Gehaltsliste' "$B" 2>/dev/null | wc -l | tr -d ' '; }

# Ein Zurueckholen, angehalten, waehrend der Stand lesbar daliegt: setzt LAUF.
angehalten() {
  rm -f "$TMP/angekommen"
  touch "$TMP/halt"
  umgebung bash "$DIENST/wiederherstellen.sh" --firmenordner-bereich probe >"$TMP/erstes.log" 2>&1 &
  LAUF=$!
  for _ in $(seq 300); do [ -e "$TMP/angekommen" ] && return 0; sleep 0.1; done
  echo "das Zurueckholen kam nicht an:"; cat "$TMP/erstes.log"; exit 1
}
# Stromausfall: der Lauf und alles darunter, ohne aufzuraeumen.
abbruch() {
  angehalten
  local alle p
  alle="$LAUF"
  for p in $alle; do alle+=" $(pgrep -P "$p" | tr '\n' ' ')"; done
  # shellcheck disable=SC2086
  kill -KILL $alle 2>/dev/null
  # `env` ersetzt sich durch bash, darunter laeuft das wartende rsync.
  wait "$LAUF" 2>/dev/null
  rm -f "$TMP/halt"
  sleep 0.5
}

fertig() { # anzahl: sie steht fest, sonst fiele ein Teil nicht auf, der mittendrin endet
  echo "$TEIL: $gruen gruen, $rot rot"
  [ "$rot" = 0 ] && [ "$gruen" = "$1" ]
  exit
}

if [ "$TEIL" != deploy ]; then
echo "Nach einem Abbruch, $TEIL (restic $(restic version | awk '{print $2}'))"
sichere
pruefe "die Sicherung laeuft durch" "$(gleich "$(jq -r .status "$B/backup_report.json")" completed)" "$(tail -n 3 "$TMP/lauf.log")"

# --- 3. vorbereitet: was nie fallen darf ------------------------------------------
mkdir -p "$B/.zurueck.eigene-notizen" "$B/.zurueck" "$B/zurueck.ABC123" "$TMP/fremd" "$B/vor_wiederherstellung"
for o in "$B/.zurueck.eigene-notizen" "$B/.zurueck" "$B/zurueck.ABC123" "$TMP/fremd" "$B/vor_wiederherstellung"; do echo bleibt >"$o/x"; done
ln -s "$TMP/fremd" "$B/.zurueck.ABCDEF"
echo bleibt >"$B/.drill.ABCDEF"

# --- 1. Abbruch, dann raeumt der naechste Lauf --------------------------------------
if [ "$TEIL" = sicherung ]; then
abbruch
pruefe "nach kill -9 liegt der Stand lesbar da (sonst pruefte das hier nichts)" "$(gleich "$(lesbar)" 1)" "$(lesbar)"
sichere
pruefe "die naechste Sicherung nimmt ihn weg" "$(gleich "$(reste) $(lesbar)" "0 0")" "$(reste) $(lesbar)"
pruefe "... und nennt ihn im Protokoll" "$(ja grep -q 'Rest eines abgebrochenen Laufs weggeraeumt: .zurueck' "$TMP/lauf.log")"
fi
if [ "$TEIL" = scheitert ]; then
abbruch
SCHLUESSEL="$TMP/gibt-es-nicht" sichere
pruefe "auch eine, die selbst scheitert" "$(gleich "$(jq -r .status "$B/backup_report.json") $(lesbar)" "partial_failure 0")"
fi
if [ "$TEIL" = zurueckholen ]; then
abbruch
zurueck
pruefe "ein neues Zurueckholen nimmt ihn weg und gelingt" "$(gleich "$? $(reste) $(lesbar)" "0 0 0")" "$(tail -n 2 "$TMP/zurueck.log")"
fi
if [ "$TEIL" = drill ]; then
abbruch
mkdir "$B/.drill.Ab12Cd" && echo 'Gehaltsliste' >"$B/.drill.Ab12Cd/rest"
umgebung bash "$DIENST/restore-drill.sh" >"$TMP/drill.log" 2>&1
pruefe "der Wiederherstellungstest ebenso, auch seine eigenen Reste" "$(gleich "$(reste) $(lesbar)" "0 0")" "$(reste) $(lesbar) $(tail -n 2 "$TMP/drill.log")"
fi

# --- 2. GEGENPROBE: waehrend eines laufenden -----------------------------------------
if [ "$TEIL" = laeuft ]; then
echo 'inzwischen geaendert' >"$F/liste.txt"
angehalten
mkdir "$B/.zurueck.Ab12Cd" && echo 'Gehaltsliste' >"$B/.zurueck.Ab12Cd/rest"
sichere
pruefe "GEGENPROBE: eine Sicherung waehrenddessen laeuft und laesst den Ordner stehen" \
  "$(gleich "$(jq -r .status "$B/backup_report.json") $(lesbar)" "completed 2")" "$(lesbar)"
umgebung bash "$DIENST/wiederherstellen.sh" --probe >"$TMP/zurueck.log" 2>&1
pruefe "GEGENPROBE: ein zweites Zurueckholen auch, und es nimmt nur seinen eigenen weg" "$(gleich "$? $(lesbar)" "0 2")" "$(lesbar)"
rm -f "$TMP/halt"
wait "$LAUF"
pruefe "das erste wird fertig, mit dem Inhalt aus dem Stand" "$(gleich "$? $(cat "$F/liste.txt")" "0 Gehaltsliste, Fassung im Stand")" "$(tail -n 2 "$TMP/erstes.log")"
sichere
pruefe "danach faellt auch der aeltere Rest" "$(gleich "$(reste) $(lesbar)" "0 0")"
fi

# --- 3. GEGENPROBE: was bleibt ----------------------------------------------------------
pruefe "GEGENPROBE: anders benannte Ordner, eine Datei, ein Verweis und sein Ziel bleiben" \
  "$(gleich "$(cat "$B"/.zurueck.eigene-notizen/x "$B"/.zurueck/x "$B"/zurueck.ABC123/x "$TMP"/fremd/x "$B"/vor_wiederherstellung/x "$B"/.zurueck.ABCDEF/x "$B"/.drill.ABCDEF | grep -c bleibt)" 7)"
pruefe "GEGENPROBE: die Staende sind vollstaendig" \
  "$(RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$B"/staende-* check --read-data >/dev/null 2>&1 && echo ja || echo nein)"
case "$TEIL" in sicherung) fertig 6 ;; laeuft) fertig 7 ;; *) fertig 4 ;; esac
fi

# --- 4. Der Abzug vor einem Deploy --------------------------------------------------------
# shellcheck source=../lib/deploy-abzug.sh
source "$WURZEL/scripts/lib/deploy-abzug.sh"
A="$TMP/db-backups"
deploy_abzug "$A/pre-deploy_neu.sql.gz.enc" "$S"
pruefe "Deploy: der Abzug ist verschluesselt, nur fuer den Besitzer, und laesst sich lesen" \
  "$(gleich "$? $(head -c 8 "$A/pre-deploy_neu.sql.gz.enc") $(stat -c%a "$A/pre-deploy_neu.sql.gz.enc") $(openssl enc -d -aes-256-cbc -pbkdf2 -in "$A/pre-deploy_neu.sql.gz.enc" -pass "file:$S" | gunzip | grep -c 'dump complete')" "0 Salted__ 600 1")"
deploy_abzug "$A/pre-deploy_ohne.sql.gz.enc" "$TMP/gibt-es-nicht" 2>/dev/null
pruefe "... ohne Schluessel entsteht keiner, und der Deploy haelt an" "$(gleich "$? $(ls "$A")" "1 pre-deploy_neu.sql.gz.enc")"
printf '#!/bin/bash\necho halb\n' >"$TMP/bin/pg_dump"
deploy_abzug "$A/pre-deploy_halb.sql.gz.enc" "$S"
pruefe "... ein unvollstaendiger zaehlt nicht" "$(gleich "$? $(ls "$A")" "1 pre-deploy_neu.sql.gz.enc")"
for t in 13 15; do echo x >"$A/pre-deploy_$t.sql.gz.enc"; touch -d "@$(($(date +%s) - t * 86400))" "$A/pre-deploy_$t.sql.gz.enc"; done
echo alt >"$A/pre-deploy_0046fd16_20261003_185251.sql"
echo eigenes >"$A/export.sql.gz.enc"
touch -d "@$(($(date +%s) - 90 * 86400))" "$A"/pre-deploy_0046fd16_20261003_185251.sql "$A/export.sql.gz.enc"
deploy_abzuege_ablaufen "$A"
pruefe "nach 14 Tagen entfaellt er, GEGENPROBE: juengere, alte im Klartext und Eigenes bleiben" \
  "$(gleich "$(cd "$A" && printf '%s ' *)" "export.sql.gz.enc pre-deploy_0046fd16_20261003_185251.sql pre-deploy_13.sql.gz.enc pre-deploy_neu.sql.gz.enc ")" "$(ls "$A")"

fertig 4
