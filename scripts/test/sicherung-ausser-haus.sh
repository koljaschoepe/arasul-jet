#!/bin/bash
# =============================================================================
# sicherung-ausser-haus.sh — die Kopie an einem Ziel ueber SFTP oder S3 (J76)
# =============================================================================
# Prueft `services/backup-service/ausser-haus.sh` mit echtem restic gegen ein
# EIGENES Ziel: ein sshd auf 127.0.0.1 und ein S3-Dienst (versitygw) ueber TLS.
# Es gibt kein Konto und keinen fremden Server. Den ganzen Weg mit Plattform,
# Oberflaechen-API und leerem Server geht scripts/test/ausser-haus-abnahme.sh.
#
#   1. Ohne Ziel passiert nichts.
#   2. Der Hostschluessel wird gezeigt, bevor sich jemand anmeldet.
#   3. Uebertragen, zweimal; am Ziel liegt nur Chiffrat.
#   4. Aufbewahrung 7/12/60; fremde Dateien und fremde Staende bleiben.
#   5. Ausfaelle (anderer Hostschluessel, Ziel weg, Ziel steht still, Ziel
#      voll, Anmeldung falsch) halten die Sicherung am Geraet nicht auf, und
#      der Bericht nennt sie.
#   6. Ein leerer Server holt mit Ziel, Zugang und Code zurueck.
#   7. Ein neuer Server mit altem Schluessel wartet, statt zu uebertragen.
#   8. Staende eines frueheren Schluessels am Ziel stehen in der Liste, mit Zahl,
#      Alter und Groesse, und bleiben liegen (J87).
#   9. Eine liegen gebliebene Sperre am Ziel haelt den leeren Server nicht auf,
#      und ein Zielwechsel waehrend einer Uebertragung hinterlaesst keine (J87).
#  10. Zugang und Schluessel stehen in keiner Ausgabe und keinem Bericht.
#
# Braucht restic, jq, rsync, sshd, openssl, GNU find/stat. S3 nur, wenn
# VERSITYGW auf das Programm zeigt (in der CI immer).
# Aufruf: [VERSITYGW=<programm>] bash scripts/test/sicherung-ausser-haus.sh
# Beide Haelften (sftp, s3) haben eigene Ordner und laufen nebeneinander; mit
# TEIL=sftp oder TEIL=s3 nur eine.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DIENST="$WURZEL/services/backup-service"

if [ -z "${TEIL:-}" ]; then
  ablage="$(mktemp -d)"
  TEIL=sftp bash "$0" >"$ablage/sftp" 2>&1 &
  sftp_pid=$!
  TEIL=s3 bash "$0" >"$ablage/s3" 2>&1 &
  s3_pid=$!
  rc=0
  wait "$sftp_pid" || rc=1
  wait "$s3_pid" || rc=1
  cat "$ablage/sftp" "$ablage/s3"
  rm -rf "$ablage"
  exit "$rc"
fi

for gnu in findutils coreutils gnu-tar; do
  [ -d "/opt/homebrew/opt/$gnu/libexec/gnubin" ] && PATH="/opt/homebrew/opt/$gnu/libexec/gnubin:$PATH"
done
[ -x /opt/homebrew/bin/rsync ] && PATH="$PATH:/opt/homebrew/bin"
if [ -n "${RESTIC_ORDNER:-}" ]; then PATH="$RESTIC_ORDNER:$PATH"; fi
for werkzeug in restic jq rsync sha256sum openssl ssh-keyscan timeout; do
  command -v "$werkzeug" >/dev/null 2>&1 || { echo "FEHLT: $werkzeug"; exit 1; }
done
SSHD="$(command -v sshd || echo /usr/sbin/sshd)"
[ -x "$SSHD" ] || { echo "FEHLT: sshd"; exit 1; }
if [ -n "${CI:-}" ] && [ -z "${VERSITYGW:-}" ]; then echo "FEHLT: VERSITYGW"; exit 1; fi

# Am Mac fehlt flock; dieses sperrt dieselbe Datei ueber denselben Deskriptor.
TMP="$(mktemp -d)"
TMP="$(cd "$TMP" && pwd -P)"
mkdir -p "$TMP/bin"
if ! command -v flock >/dev/null 2>&1; then
  cat >"$TMP/bin/flock" <<'PERL'
#!/usr/bin/perl
use Fcntl ':flock';
my $fd = pop @ARGV;
my $ende = time + ($ARGV[0] eq '-w' ? $ARGV[1] : 0);
open(my $f, ">&=", $fd) or exit 1;
until (flock($f, LOCK_EX | LOCK_NB)) { exit 1 if time >= $ende; select(undef, undef, undef, 0.2); }
PERL
  printf '#!/bin/sh\nexec "$@"\n' >"$TMP/bin/setsid"
  chmod +x "$TMP/bin/flock" "$TMP/bin/setsid"
fi
# Das flock im Image (busybox) kennt kein `-w`; hier auch keines. `-a flock`: busybox erkennt sich am Namen.
mv "$TMP/bin/flock" "$TMP/bin/flock.echt" 2>/dev/null || ln -s "$(command -v flock)" "$TMP/bin/flock.echt"
printf '#!/bin/bash\n[ "$1" != -w ] || { echo "flock: unrecognized option: w" >&2; exit 1; }\nexec -a flock "%s" "$@"\n' "$TMP/bin/flock.echt" >"$TMP/bin/flock"
chmod +x "$TMP/bin/flock"
PATH="$TMP/bin:$PATH"

SSHD_PID=""
S3_PID=""
TMPFS=""
aufraeumen() {
  # shellcheck disable=SC2086
  [ -n "$SSHD_PID" ] && { kill -CONT $(pgrep -P "$SSHD_PID") 2>/dev/null; kill "$SSHD_PID" 2>/dev/null; }
  [ -n "$S3_PID" ] && kill "$S3_PID" 2>/dev/null
  [ -n "$TMPFS" ] && sudo umount -l "$TMPFS" 2>/dev/null
  chmod -R u+rwx "$TMP" 2>/dev/null
  rm -rf "$TMP"
}
trap aufraeumen EXIT

gruen=0
rot=0
pruefe() {
  if [ "$2" = ja ]; then
    gruen=$((gruen + 1))
    printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else
    rot=$((rot + 1))
    printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"
  fi
}
ja() { if "$@"; then echo ja; else echo nein; fi; }
gleich() { if [ "$1" = "$2" ]; then echo ja; else echo nein; fi; }

# --- Das Geraet -----------------------------------------------------------------
export TZ=UTC
export BACKUP_STAND_CACHE="$TMP/cache"
export BACKUP_STAND_RESERVE_MB=1
export BACKUP_ZIEL_PAUSE_S=1
export APPS_BACKUP_DIR="$TMP/arasul/apps"
export FLOWS_BACKUP_DIR="$TMP/arasul/flows"
export FIRMENORDNER_BACKUP_DIR="$TMP/arasul/firmenordner"
export CONFIG_BACKUP_DIR="$TMP/arasul/konfiguration"
export BACKUP_STAND_DB_QUELLE="$TMP/arasul/datenbank"
export STAENDE_SKRIPT="$DIENST/staende.sh"
export AUSSER_HAUS_SKRIPT="$DIENST/ausser-haus.sh"
export ZIEL_SITZUNG_ORT="$TMP/sitzung"
mkdir -p "$ZIEL_SITZUNG_ORT"
export ZIEL_PROTOKOLL="$TMP/ausgabe.log"
ALLES="$TMP/alles.log"
geraet() { # ordner schluesseldatei
  export BACKUP_DIR="$1" BACKUP_ENCRYPT_KEY_FILE="$2"
  mkdir -p "$1"
}
neuer_schluessel() { head -c 20 /dev/urandom | base32 | tr -d '=\n' >"$1"; }
neuer_schluessel "$TMP/schluessel"
geraet "$TMP/backups" "$TMP/schluessel"
# shellcheck source=../../services/backup-service/staende.sh
source "$DIENST/staende.sh"
S="$TMP/schluessel"
REPO="$(stand_repo "$BACKUP_DIR" "$S")"

mkdir -p "$APPS_BACKUP_DIR/demo" "$FLOWS_BACKUP_DIR" "$BACKUP_STAND_DB_QUELLE/apps" \
  "$FIRMENORDNER_BACKUP_DIR/posix/projects/probe" "$CONFIG_BACKUP_DIR/config/secrets"
echo '{"id":"demo"}' >"$APPS_BACKUP_DIR/demo/app.json"
echo 'select 1;' >"$BACKUP_STAND_DB_QUELLE/arasul_db.sql"
echo 'Angebot, Fassung eins' >"$FIRMENORDNER_BACKUP_DIR/posix/projects/probe/angebot.txt"
printf 'jwt-geheimnis-des-alten-servers' >"$CONFIG_BACKUP_DIR/config/secrets/jwt_secret"
QUELLEN=("$BACKUP_STAND_DB_QUELLE" "$APPS_BACKUP_DIR" "$FLOWS_BACKUP_DIR" "$FIRMENORDNER_BACKUP_DIR" "$CONFIG_BACKUP_DIR")
sichere() { STAND_ZEIT="$1" stand_sichern "$REPO" "$S" "${QUELLEN[@]}"; }

# Jede Ausgabe wandert mit nach $ALLES: dort wird am Ende nach Geheimnissen gesucht.
haus() {
  local aus rc=0
  aus=$("$DIENST/ausser-haus.sh" "$@" 2>&1) || rc=$?
  # `schluessel` gibt den Code mit Absicht aus.
  [ "$1" = schluessel ] || printf '%s\n' "$aus" >>"$ALLES"
  printf '%s' "$aus"
  return "$rc"
}
ergebnis() { sed -n 's/^ERGEBNIS //p' <<<"$1" | tail -n1; }
bericht() { jq -rc "$1" "$BACKUP_DIR/ziel_bericht.json"; }

# --- Das Ziel ueber SFTP ----------------------------------------------------------
Z="$TMP/ziel"
mkdir -p "$Z/heim" "$Z/ssh"
ssh-keygen -q -t ed25519 -N '' -f "$Z/ssh/host1"
ssh-keygen -q -t ed25519 -N '' -f "$Z/ssh/host2"
ssh-keygen -q -t ed25519 -N '' -f "$Z/ssh/zugang"
ssh-keygen -q -t ed25519 -N '' -f "$Z/ssh/fremd"
cp "$Z/ssh/zugang.pub" "$Z/ssh/authorized_keys"
PORT=$((20000 + RANDOM % 20000))
[ "$TEIL" = s3 ] && PORT=$((PORT + 20001))
sshd_an() { # hostschluessel
  cat >"$Z/ssh/sshd.conf" <<EOC
Port $PORT
ListenAddress 127.0.0.1
HostKey $1
PidFile none
AuthorizedKeysFile $Z/ssh/authorized_keys
StrictModes no
PasswordAuthentication no
KbdInteractiveAuthentication no
UsePAM no
LogLevel VERBOSE
Subsystem sftp internal-sftp
EOC
  # Ab OpenSSH 9.8 weist sshd eine Adresse nach abgebrochenen Anmeldungen eine
  # Zeit lang ab, und die Strafen summieren sich. Dieser Test bricht mit Absicht
  # viele ab (ssh-keyscan, eingefrorene Sitzungen), alle von 127.0.0.1. Ein
  # aelteres sshd kennt die Zeile nicht.
  "$SSHD" -t -f "$Z/ssh/sshd.conf" -o PerSourcePenalties=no 2>/dev/null &&
    echo "PerSourcePenalties no" >>"$Z/ssh/sshd.conf"
  "$SSHD" -D -e -f "$Z/ssh/sshd.conf" 2>>"$Z/ssh/sshd.log" &
  SSHD_PID=$!
  for _ in $(seq 50); do
    grep -q ssh-ed25519 <<<"$(ssh-keyscan -t ed25519 -p "$PORT" 127.0.0.1 2>/dev/null)" && break
    sleep 0.1
  done
}
sshd_aus() {
  # shellcheck disable=SC2046
  kill $(pgrep -P "$SSHD_PID") "$SSHD_PID" 2>/dev/null
  wait "$SSHD_PID" 2>/dev/null
  SSHD_PID=""
}
ziel_sftp() { # pfad fingerabdruck [schluessel]
  jq -cn --arg p "$1" --arg f "$2" --arg k "$(cat "${3:-$Z/ssh/zugang}")" --arg u "$(id -un)" --argjson port "$PORT" \
    '{art: "sftp", host: "127.0.0.1", port: $port, benutzer: $u, pfad: $p, ssh_schluessel: $k, fingerabdruck: $f}'
}

# --- Ein frueherer Schluessel am Ziel (J87) -------------------------------------------
fremde() { jq -c '.staende' "$BACKUP_DIR/ziel_fremde.json"; }
# Ein Repo mit anderem Schluessel, zwei Staende, 200 und 40 Tage alt.
# RESTIC_* fuer das Ziel setzt der Aufrufer.
neuer_schluessel "$TMP/schluessel-alt"
ALTNAME="staende-$(stand_abdruck "$TMP/schluessel-alt")"
altes_repo() { # adresse ordner
  local r=(env RESTIC_PASSWORD_FILE="$TMP/schluessel-alt" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$1/$ALTNAME") n=200 datei
  mkdir -p "$TMP/altquelle"
  head -c 300000 /dev/urandom >"$TMP/altquelle/a"
  "${r[@]}" init -q && "${r[@]}" backup -q "$TMP/altquelle" && echo b >"$TMP/altquelle/b" && "${r[@]}" backup -q "$TMP/altquelle"
  for datei in "$2/$ALTNAME"/snapshots/*; do touch -d "@$(($(date +%s) - n * 86400))" "$datei"; n=40; done
}
altes_soll() { # ordner
  jq -nc --arg n "$ALTNAME" --argjson b "$(find "$1/$ALTNAME" -type f -printf '%s\n' | awk '{s += $1} END {print s}')" \
    --arg a "$(date -d "@$(($(date +%s) - 200 * 86400))" +%F)" --arg z "$(date -d "@$(($(date +%s) - 40 * 86400))" +%F)" '[{name: $n, anzahl: 2, bytes: $b, aeltester: $a, neuester: $z}]'
}
altes_ist() { fremde | jq -c 'map(.aeltester |= .[0:10] | .neuester |= .[0:10])'; }
altes_abbild() { (cd "$1/$ALTNAME" && find . -type f -exec sha256sum {} + | sort -k2 | sha256sum); }

echo "Ausser Haus, $TEIL (restic $(restic version | awk '{print $2}'))"

# --- 1. Ohne Ziel -------------------------------------------------------------------
sichere "2026-09-01 01:00:00"
haus anstossen >/dev/null
haus uebertragen >/dev/null
pruefe "ohne Ziel: kein Bericht, kein Ordner" "$(if [ ! -e "$BACKUP_DIR/ziel_bericht.json" ] && [ ! -e "$BACKUP_DIR/ausser-haus" ]; then echo ja; else echo nein; fi)"

if [ "$TEIL" = sftp ]; then
# --- 2. Einrichten ------------------------------------------------------------------
sshd_an "$Z/ssh/host1"
FP="$(ssh-keygen -lf "$Z/ssh/host1.pub" | awk '{print $2}')"
aus=$(ARASUL_ZIEL="$(ziel_sftp "$Z/heim/ablage" '')" haus pruefen)
pruefe "ohne Bestaetigung: der Fingerabdruck wird gezeigt" \
  "$(gleich "$(jq -r '.art + " " + .fingerabdruck' <<<"$(ergebnis "$aus")")" "hostschluessel_bestaetigen $FP")"
pruefe "und niemand hat sich angemeldet" "$(grep -q Accepted "$Z/ssh/sshd.log" && echo nein || echo ja)"
aus=$(ARASUL_ZIEL="$(ziel_sftp "$Z/heim/ablage" "$FP" "$Z/ssh/fremd")" haus pruefen)
pruefe "falscher Zugang: Anmeldung" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" anmeldung)" "$(ergebnis "$aus")"
aus=$(ARASUL_ZIEL="$(ziel_sftp "/gibt/es/nicht" "$FP")" haus pruefen)
pruefe "Ordner nicht anlegbar" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" ordner)" "$(tr '\n' ' ' <<<"$aus")"
aus=$(ARASUL_ZIEL="$(ziel_sftp $'/x\nProxyCommand id' "$FP")" haus pruefen)
pruefe "ein Umbruch im Pfad wird abgewiesen" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" angaben)"
aus=$(ARASUL_ZIEL="$(ziel_sftp "$Z/heim/ablage" "$FP")" haus pruefen)
pruefe "pruefen gelingt" "$(gleich "$(jq -c '[.ok, .staende]' <<<"$(ergebnis "$aus")")" '[true,0]')" "$(ergebnis "$aus")"
pruefe "pruefen behaelt nichts" "$(ja [ ! -e "$BACKUP_DIR/ausser-haus/ziel.enc" ])"
aus=$(ARASUL_ZIEL="$(ziel_sftp "$Z/heim/ablage" "$FP")" haus setzen)
pruefe "setzen gelingt" "$(gleich "$(jq -c '[.ok, .wartet]' <<<"$(ergebnis "$aus")")" '[true,false]')" "$(ergebnis "$aus")"
pruefe "der Zugang liegt nur als Chiffrat da" "$(gleich "$(head -c 8 "$BACKUP_DIR/ausser-haus/ziel.enc")" Salted__)"

# --- 3. Uebertragen -------------------------------------------------------------------
# Ein beendeter Lauf haelt seine Sperre im Image noch bis zu einer Sekunde (timeout von busybox).
(exec 7>"$BACKUP_DIR/ausser-haus/.sperre"; flock -n 7; exec sleep 1) &
sleep 0.2
haus uebertragen >/dev/null
pruefe "uebertragen, auch gleich nach einem beendeten Lauf" "$(gleich "$(bericht .status)" ok)" "$(bericht .)"
pruefe "ein Stand am Ziel, mit Inhalt" \
  "$(gleich "$(jq -c '[(.staende | length), .staende[0].inhalt.apps, .staende[0].inhalt.bereiche]' "$BACKUP_DIR/ziel_staende.json")" '[1,["demo"],["probe"]]')"
ZREPO="$Z/heim/ablage/arasul-sicherung/$(basename "$REPO")"
stand_klartext "$Z/heim/ablage"
pruefe "am Ziel nur Chiffrat" "$(gleich "$STAND_KLARTEXT" 0)" "$STAND_KLARTEXT_DATEIEN"
pruefe "kein Name am Ziel" "$(grep -raqE 'demo|angebot' "$Z/heim/ablage" && echo nein || echo ja)"
haus uebertragen >/dev/null
pruefe "derselbe Stand geht nicht doppelt" "$(gleich "$(jq '.staende | length' "$BACKUP_DIR/ziel_staende.json")" 1)"
STAND_EXTRA_TAGS=(vorher fuer:geraet)
sichere "2026-09-01 02:00:00"
STAND_EXTRA_TAGS=()
haus uebertragen >/dev/null
pruefe "ein Stand vor einem Zurueckholen bleibt am Geraet" "$(gleich "$(jq '.staende | length' "$BACKUP_DIR/ziel_staende.json")" 1)"

pruefe "GEGENPROBE: nur eigene Staende am Ziel, die Liste der fremden ist leer" "$(gleich "$(fremde)" '[]')" "$(fremde)"

# --- 4. Aufbewahrung und Fremdes --------------------------------------------------------
echo "fremde Datei" >"$Z/heim/ablage/arasul-sicherung/fremd.txt"
mkdir -p "$TMP/fremdquelle" && echo x >"$TMP/fremdquelle/x"
RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" backup -q --host anderer --tag arasul --time "2020-01-01 00:00:00" "$TMP/fremdquelle"
RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" backup -q --host arasul --tag eigenes --time "2020-01-02 00:00:00" "$TMP/fremdquelle"
altes_repo "$Z/heim/ablage/arasul-sicherung" "$Z/heim/ablage/arasul-sicherung"
ALTES_VORHER="$(altes_abbild "$Z/heim/ablage/arasul-sicherung")"
mkdir -p "$Z/heim/ablage/arasul-sicherung/staende-eigener-ordner" && echo x >"$Z/heim/ablage/arasul-sicherung/staende-eigener-ordner/x"
# Zehn aeltere Naechte liegen schon da; die elfte uebertraegt und raeumt auf.
for tag in 02 03 04 05 06 07 08 09 10 11; do
  RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" backup -q --host arasul --tag arasul \
    --time "2026-09-$tag 03:00:00" "$TMP/fremdquelle"
done
echo "Angebot vom 12" >"$FIRMENORDNER_BACKUP_DIR/posix/projects/probe/angebot.txt"
sichere "2026-09-12 03:00:00"
haus uebertragen >/dev/null
pruefe "Staende eines frueheren Schluessels: Zahl, Alter, Groesse, und nur sie" \
  "$(gleich "$(altes_ist)" "$(altes_soll "$Z/heim/ablage/arasul-sicherung")")" "$(altes_ist)"
am_ziel=$(RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" snapshots --json)
# 7 Tage (06. bis 12.09.), dazu die Woche davor (01. bis 06.09.: der 6. ist ihr letzter Tag).
eigene=$(jq -r '[.[] | select(.hostname == "arasul" and (.tags | index("arasul"))) | .time[0:10]] | sort | join(" ")' <<<"$am_ziel")
passt=nein
[[ "$eigene" == *"2026-09-06 2026-09-07 2026-09-08 2026-09-09 2026-09-10 2026-09-11 2026-09-12" ]] \
  && [ "$(wc -w <<<"$eigene")" -le 8 ] && passt=ja
pruefe "Aufbewahrung 7/12/60 am Ziel" "$passt" "$eigene"
pruefe "fremde Staende im selben Repo bleiben" \
  "$(gleich "$(jq '[.[] | select(.hostname == "anderer" or (.tags | index("eigenes")))] | length' <<<"$am_ziel")" 2)"
pruefe "fremde Dateien am Ziel bleiben" "$(ja [ -f "$Z/heim/ablage/arasul-sicherung/fremd.txt" ])"
pruefe "das Repo am Ziel ist heil" \
  "$(RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" check --read-data >/dev/null 2>&1 && echo ja || echo nein)"

# --- 5. Ausfaelle -------------------------------------------------------------------------
letzte=$(bericht .letzte.stand)
sshd_aus
haus uebertragen >/dev/null
pruefe "Ziel weg: der Bericht sagt es" "$(gleich "$(bericht '.status + " " + .fehler.art')" "fehler nicht_erreichbar")" "$(bericht .fehler)"
pruefe "die letzte gelungene Uebertragung bleibt stehen" "$(gleich "$(bericht .letzte.stand)" "$letzte")"
seit=$(bericht .fehler.seit)
sleep 1
haus uebertragen >/dev/null
pruefe "derselbe Ausfall behaelt seinen Beginn" "$(gleich "$(bericht .fehler.seit)" "$seit")"
# Endet ssh schnell, verliert restic manchmal dessen Meldung. Dieses verliert sie immer.
RESTIC_ECHT="$(command -v restic)"
mkdir -p "$TMP/stumm"
cat >"$TMP/stumm/restic" <<EOC
#!/bin/bash
"$RESTIC_ECHT" "\$@" 2> >(grep -v '^subprocess ssh:' >&2)
EOC
chmod +x "$TMP/stumm/restic"
PATH="$TMP/stumm:$PATH" haus uebertragen >/dev/null
pruefe "und auch, wenn restic die Meldung von ssh verliert" "$(gleich "$(bericht .fehler.art)" nicht_erreichbar)" "$(bericht .fehler)"
sshd_an "$Z/ssh/host2"
PATH="$TMP/stumm:$PATH" haus uebertragen >/dev/null
pruefe "... der gewechselte Hostschluessel ebenso" "$(gleich "$(bericht .fehler.art)" hostschluessel)" "$(bericht .fehler)"
: >"$Z/ssh/sshd.log"
haus uebertragen >/dev/null
pruefe "anderer Hostschluessel: abgelehnt" "$(gleich "$(bericht .fehler.art)" hostschluessel)" "$(bericht .fehler)"
pruefe "und niemand hat sich angemeldet" "$(grep -q Accepted "$Z/ssh/sshd.log" && echo nein || echo ja)"
aus=$(ARASUL_ZIEL="$(ziel_sftp "$Z/heim/ablage" "$FP")" haus pruefen)
pruefe "pruefen nennt den neuen Fingerabdruck" \
  "$(gleich "$(jq -r '.art + " " + .fingerabdruck' <<<"$(ergebnis "$aus")")" "hostschluessel $(ssh-keygen -lf "$Z/ssh/host2.pub" | awk '{print $2}')")"
sichere "2026-09-13 03:00:00"
pruefe "die Sicherung am Geraet laeuft dabei weiter" "$(ja [ -n "$STAND_ID" ])" "$STAND_FEHLER"
sshd_aus
sshd_an "$Z/ssh/host1"
haus uebertragen >/dev/null
pruefe "danach gelingt es wieder, der Fehler ist weg" "$(gleich "$(bericht '.status + " " + (.fehler | tostring)')" "ok null")"

# Ein Ziel, das mitten im Schreiben stillsteht.
head -c 30000000 /dev/urandom >"$APPS_BACKUP_DIR/demo/gross.bin"
sichere "2026-09-14 03:00:00"
beginn=$SECONDS
BACKUP_ZIEL_FRIST_S=12 haus anstossen >/dev/null
pruefe "anstossen wartet nicht" "$(ja [ $((SECONDS - beginn)) -lt 5 ])"
for _ in $(seq 100); do
  sitzungen=$(pgrep -P "$SSHD_PID" | tr '\n' ' ')
  [ "$(du -sk "$ZREPO" | cut -f1)" -gt 1500 ] && break
  sleep 0.05
done
for p in $sitzungen; do
  # shellcheck disable=SC2046
  kill -STOP "$p" $(pgrep -P "$p") 2>/dev/null
done
beginn=$SECONDS
sichere "2026-09-15 03:00:00"
stand_aufbewahren "$REPO" "$S"
rc=$?
pruefe "waehrenddessen: Stand und Aufbewahrung am Geraet, ungebremst" \
  "$(if [ "$rc" = 0 ] && [ $((SECONDS - beginn)) -lt 15 ] && [ -n "$STAND_ID" ]; then echo ja; else echo nein; fi)" "$((SECONDS - beginn)) s"
for _ in $(seq 120); do
  [ "$(bericht .status)" = laeuft ] || break
  sleep 1
done
pruefe "ein stilles Ziel endet an der Frist" "$(gleich "$(bericht .fehler.art)" zeitlimit)" "$(bericht .)"
for p in $sitzungen; do
  # shellcheck disable=SC2046
  kill -CONT "$p" $(pgrep -P "$p") 2>/dev/null
done
haus uebertragen >/dev/null
pruefe "die naechste Uebertragung holt es nach" "$(gleich "$(bericht .status)" ok)" "$(bericht .)"

# Das Ziel wechselt, waehrend eine Uebertragung laeuft.
head -c 30000000 /dev/urandom >"$APPS_BACKUP_DIR/demo/gross.bin"
sichere "2026-09-15 05:00:00"
cp "$BACKUP_DIR/ausser-haus/ziel.enc" "$TMP/ziel.alt"
alt_bericht=$(cat "$BACKUP_DIR/ziel_bericht.json")
haus anstossen >/dev/null
for _ in $(seq 100); do
  sitzungen=$(pgrep -P "$SSHD_PID" | tr '\n' ' ')
  [ "$(bericht .status)" = laeuft ] && [ -n "$sitzungen" ] && break
  sleep 0.05
done
for p in $sitzungen; do
  # shellcheck disable=SC2046
  kill -STOP "$p" $(pgrep -P "$p") 2>/dev/null
done
lauf=$(cat "$BACKUP_DIR/ausser-haus/.lauf")
ARASUL_ZIEL="$(ziel_sftp "$Z/heim/anderswo" "$FP")" haus setzen >/dev/null
pruefe "anderes Ziel: die laufende Uebertragung ist zu Ende" "$(if kill -0 "$lauf" 2>/dev/null; then echo nein; else echo ja; fi)"
sleep 2
pruefe "und der Bericht gehoert dem neuen" "$(gleich "$(bericht '.ziel.pfad + " " + .status + " " + (.letzte | tostring)')" "$Z/heim/anderswo neu null")" "$(bericht .)"
haus uebertragen >/dev/null
pruefe "das neue Ziel bekommt den Stand" "$(gleich "$(bericht '.status + " " + (.staende | tostring)')" "ok 1")" "$(bericht .)"
for p in $sitzungen; do
  # shellcheck disable=SC2046
  kill -CONT "$p" $(pgrep -P "$p") 2>/dev/null
done
cp "$TMP/ziel.alt" "$BACKUP_DIR/ausser-haus/ziel.enc"
printf '%s\n' "$alt_bericht" >"$BACKUP_DIR/ziel_bericht.json"
haus uebertragen >/dev/null
pruefe "das alte Ziel nimmt danach wieder an" "$(gleich "$(bericht '.status + " " + (.hinweis | tostring)')" "ok null")" "$(bericht .)"

# Dasselbe, und das Ziel antwortet dabei: dann bleibt dort keine Sperre liegen.
head -c 60000000 /dev/urandom >"$APPS_BACKUP_DIR/demo/gross.bin"
sichere "2026-09-15 06:00:00"
haus anstossen >/dev/null
for _ in $(seq 300); do
  [ -n "$(ls "$ZREPO/locks")" ] && [ "$(pgrep -P "$SSHD_PID" | wc -l)" -gt 0 ] && break
  sleep 0.05
done
gesehen=$(ja [ -n "$(ls "$ZREPO/locks")" ])
aus=$(ARASUL_ZIEL="$(ziel_sftp "$Z/heim/anderswo" "$FP")" haus setzen)
pruefe "Zielwechsel waehrend der Uebertragung: gelingt, am alten Ziel bleibt keine Sperre" \
  "$(gleich "$gesehen $(jq -r .ok <<<"$(ergebnis "$aus")") $(ls "$ZREPO/locks" | wc -l | tr -d ' ')" "ja true 0")" "$gesehen $(ergebnis "$aus") $(ls "$ZREPO/locks")"
cp "$TMP/ziel.alt" "$BACKUP_DIR/ausser-haus/ziel.enc"
printf '%s\n' "$alt_bericht" >"$BACKUP_DIR/ziel_bericht.json"
rm -f "$APPS_BACKUP_DIR/demo/gross.bin"
# Der juengste Stand ist wieder klein: er muss unten auf das kleine Ziel passen.
sichere "2026-09-15 07:00:00"
haus uebertragen >/dev/null

# Ein volles Ziel (tmpfs ueber sudo, also in der CI).
if [ "$(uname)" = Linux ] && sudo -n true 2>/dev/null; then
  TMPFS="$Z/klein"
  mkdir -p "$TMPFS"
  sudo mount -t tmpfs -o "size=40m,uid=$(id -u)" tmpfs "$TMPFS"
  cp -a "$BACKUP_DIR" "$TMP/backups2"
  (
    geraet "$TMP/backups2" "$S"
    ARASUL_ZIEL="$(ziel_sftp "$TMPFS/a" "$FP")" haus setzen >/dev/null
    haus uebertragen >/dev/null
    vorher=$(jq '.staende | length' "$BACKUP_DIR/ziel_staende.json")
    head -c 60000000 /dev/urandom >"$APPS_BACKUP_DIR/demo/gross2.bin"
    STAND_ZEIT="2026-09-16 03:00:00" stand_sichern "$(stand_repo "$BACKUP_DIR" "$S")" "$S" "${QUELLEN[@]}"
    haus uebertragen >/dev/null
    bericht '.status + " " + .fehler.art' >"$TMP/voll"
    RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$TMPFS/a/arasul-sicherung/$(basename "$REPO")" \
      --no-lock snapshots --json | jq -c --argjson v "$vorher" '[length, $v]' >"$TMP/voll-staende"
  )
  rm -f "$APPS_BACKUP_DIR/demo/gross2.bin"
  pruefe "volles Ziel: der Bericht sagt es" "$(gleich "$(cat "$TMP/voll")" "fehler voll")" "$(cat "$TMP/voll")"
  pruefe "volles Ziel: dort faellt kein Stand" "$(gleich "$(cat "$TMP/voll-staende")" '[1,1]')" "$(cat "$TMP/voll-staende")"
fi

# --- 6. Der leere Server --------------------------------------------------------------------
CODE=$(sed -E 's/(.{4})/\1-/g; s/-$//' "$S" | tr '[:upper:]' '[:lower:]')
neuer_schluessel "$TMP/schluessel-neu"
geraet "$TMP/leer" "$TMP/schluessel-neu"
aus=$(haus staende)
pruefe "leerer Server ohne Ziel: kein Ziel" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" kein_ziel)"
ARASUL_ZIEL="$(ziel_sftp "$Z/heim/ablage" "$FP")" haus setzen >/dev/null
aus=$(ARASUL_WIEDERHERSTELLUNGSCODE=AAAA-BBBB-CCCC haus staende)
pruefe "falscher Code: er passt nicht" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" code_passt_nicht)" "$(ergebnis "$aus")"
# Jemand haelt dort eine ausschliessliche Sperre, und sie gilt als lebendig:
# so sieht es nach einem Abbruch beim Aufraeumen aus.
for _ in $(seq 20); do
  RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" prune >/dev/null 2>&1 &
  HALTER=$!
  while kill -0 "$HALTER" 2>/dev/null && [ -z "$(ls "$ZREPO/locks")" ]; do sleep 0.01; done
  kill -STOP "$HALTER" 2>/dev/null
  grep -q 'already locked' <<<"$(RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" snapshots 2>&1)" && break
  kill -CONT "$HALTER" 2>/dev/null
  wait "$HALTER" 2>/dev/null
done
pruefe "am Ziel liegt eine Sperre, an der restic scheitert (sonst pruefte das hier nichts)" \
  "$(grep -q 'already locked' <<<"$(RESTIC_PASSWORD_FILE="$S" RESTIC_CACHE_DIR="$TMP/cache" restic -r "$ZREPO" snapshots 2>&1)" && echo ja || echo nein)"
aus=$(ARASUL_WIEDERHERSTELLUNGSCODE="$CODE" haus staende)
n=$(jq '.staende | length' <<<"$(ergebnis "$aus")")
pruefe "mit dem Code: die Staende von frueher, trotz der Sperre" "$(ja [ "${n:-0}" -ge 7 ])" "$n $(tr '\n' ' ' <<<"$aus" | head -c 600)"
echo "etwas anderes" >"$FIRMENORDNER_BACKUP_DIR/posix/projects/probe/angebot.txt"
stand=$(jq -r '.staende[] | select(.zeit[0:10] == "2026-09-12") | .id' <<<"$(ergebnis "$aus")")
ARASUL_WIEDERHERSTELLUNGSCODE="$CODE" bash "$DIENST/wiederherstellen.sh" --quelle ziel --stand "$stand" \
  --firmenordner-bereich probe >>"$ALLES" 2>&1
pruefe "zurueck vom Ziel, mit dem genannten Stand" \
  "$(gleich "$(cat "$FIRMENORDNER_BACKUP_DIR/posix/projects/probe/angebot.txt")" "Angebot vom 12")"
kill -CONT "$HALTER" 2>/dev/null
wait "$HALTER" 2>/dev/null
pruefe "eine Sperre am Ziel hat einen eigenen Grund" \
  "$(gleich "$(source "$DIENST/ausser-haus.sh"; ziel_fehlerart 'unable to create lock in backend: repository is already locked exclusively by PID 7')" gesperrt)"
pruefe "das alte jwt_secret fuer das Umschluesseln" \
  "$(gleich "$(ARASUL_WIEDERHERSTELLUNGSCODE="$CODE" bash "$DIENST/wiederherstellen.sh" --quelle ziel --stand "$stand" --jwt-geheimnis 2>/dev/null | sed -n 's/^ERGEBNIS jwt=//p' | base64 -d)" jwt-geheimnis-des-alten-servers)"
bash "$DIENST/wiederherstellen.sh" --quelle ziel --probe >>"$ALLES" 2>&1
pruefe "ohne Code mit neuem Schluessel: nichts, und ein Grund" \
  "$(gleich "$(jq -r .grund "$BACKUP_DIR/wiederherstellung_bericht.json")" stand_nicht_zurueckholbar)"

# --- 7. Ein neuer Server mit dem alten Schluessel ----------------------------------------------
geraet "$TMP/neu" "$S"
REPO="$(stand_repo "$BACKUP_DIR" "$S")"
sichere "2026-12-01 01:00:00"
aus=$(ARASUL_ZIEL="$(ziel_sftp "$Z/heim/ablage" "$FP")" haus setzen)
pruefe "alter Schluessel, unbekannte Staende: er wartet" "$(gleich "$(jq -c '[.ok, .wartet]' <<<"$(ergebnis "$aus")")" '[true,true]')" "$(ergebnis "$aus")"
pruefe "und nennt schon jetzt die Staende des frueheren Schluessels" "$(gleich "$(fremde | jq -r '.[].name' | grep -cx "$ALTNAME")" 1)" "$(fremde)"
haus uebertragen >/dev/null
pruefe "und uebertraegt nichts" "$(gleich "$(bericht '.status + " " + (.letzte | tostring)')" "wartet null")"
haus fortsetzen >/dev/null
haus uebertragen >/dev/null
pruefe "nach der Entscheidung \"hier weiter sichern\" schon" "$(gleich "$(bericht .status)" ok)"

# --- Der Schluessel, einmal ------------------------------------------------------------------
pruefe "der Schluessel zum Wegschliessen" "$(gleich "$(jq -r .code <<<"$(ergebnis "$(haus schluessel)")" | tr -d -)" "$(cat "$S")")"
haus schluessel-bestaetigt >/dev/null
pruefe "bestaetigt: er wird nicht noch einmal gezeigt" "$(gleich "$(jq -r .art <<<"$(ergebnis "$(haus schluessel)")")" schon_bestaetigt)"
pruefe "der Bericht weiss es" "$(gleich "$(bericht .schluessel_bestaetigt)" true)"
haus entfernen >/dev/null
pruefe "entfernen: am Geraet weg, am Ziel da" "$(if [ ! -e "$BACKUP_DIR/ausser-haus/ziel.enc" ] && [ -f "$ZREPO/config" ]; then echo ja; else echo nein; fi)"
pruefe "... auch die Liste der fremden Staende" "$(ja [ ! -e "$BACKUP_DIR/ziel_fremde.json" ])"
pruefe "GEGENPROBE: die Staende des frueheren Schluessels liegen Byte fuer Byte noch da" \
  "$(gleich "$(altes_abbild "$Z/heim/ablage/arasul-sicherung")" "$ALTES_VORHER")"

fi

# --- S3 -----------------------------------------------------------------------------------------
if [ "$TEIL" = s3 ] && [ -n "${VERSITYGW:-}" ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=localhost -addext "subjectAltName=DNS:localhost" \
    -keyout "$Z/s3.key" -out "$Z/s3.crt" 2>/dev/null
  mkdir -p "$Z/s3/sicherung"
  S3PORT=$((PORT + 1))
  S3GEHEIM="geheim-$(openssl rand -hex 12)"
  ROOT_ACCESS_KEY=probe-zugang ROOT_SECRET_KEY="$S3GEHEIM" "$VERSITYGW" --port "127.0.0.1:$S3PORT" \
    --cert "$Z/s3.crt" --key "$Z/s3.key" posix "$Z/s3" >"$Z/s3.log" 2>&1 &
  S3_PID=$!
  for _ in $(seq 50); do
    curl -sk -o /dev/null "https://localhost:$S3PORT/" && break
    sleep 0.1
  done
  export RESTIC_CACERT="$Z/s3.crt"
  ziel_s3() { # bucket geheimnis [endpunkt]
    jq -cn --arg e "${3:-https://localhost:$S3PORT}" --arg b "$1" --arg g "$2" \
      '{art: "s3", endpunkt: $e, bucket: $b, region: "us-east-1", pfad: "firma", zugangs_id: "probe-zugang", geheimnis: $g}'
  }
  geraet "$TMP/backups" "$S"
  REPO="$(stand_repo "$BACKUP_DIR" "$S")"
  aus=$(ARASUL_ZIEL="$(ziel_s3 sicherung "$S3GEHEIM" "http://localhost:$S3PORT")" haus pruefen)
  pruefe "S3: ohne TLS abgewiesen" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" angaben)"
  aus=$(ARASUL_ZIEL="$(ziel_s3 sicherung falsch)" haus pruefen)
  pruefe "S3: falscher Zugang" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" anmeldung)" "$(tr '\n' ' ' <<<"$aus")"
  aus=$(ARASUL_ZIEL="$(ziel_s3 sicherung "$S3GEHEIM")" haus setzen)
  pruefe "S3: setzen" "$(gleich "$(jq -c .ok <<<"$(ergebnis "$aus")")" true)" "$(tr '\n' ' ' <<<"$aus")"
  haus uebertragen >/dev/null
  pruefe "S3: uebertragen" "$(gleich "$(bericht .status)" ok)" "$(bericht .)"
  pruefe "S3: GEGENPROBE: nur eigene Staende, die Liste der fremden ist leer" "$(gleich "$(fremde)" '[]')" "$(fremde)"
  S3ORT="$Z/s3/sicherung/firma/arasul-sicherung"
  AWS_ACCESS_KEY_ID=probe-zugang AWS_SECRET_ACCESS_KEY="$S3GEHEIM" AWS_DEFAULT_REGION=us-east-1 \
    altes_repo "s3:https://localhost:$S3PORT/sicherung/firma/arasul-sicherung" "$S3ORT"
  ALTES_VORHER="$(altes_abbild "$S3ORT")"
  haus uebertragen >/dev/null
  pruefe "S3: Staende eines frueheren Schluessels: Zahl, Alter, Groesse" "$(gleich "$(altes_ist)" "$(altes_soll "$S3ORT")")" "$(altes_ist) soll $(altes_soll "$S3ORT")"
  pruefe "S3: GEGENPROBE: sie liegen Byte fuer Byte noch da" "$(gleich "$(altes_abbild "$S3ORT")" "$ALTES_VORHER")"
  neuer_schluessel "$TMP/schluessel-neu"
  CODE=$(tr '[:upper:]' '[:lower:]' <"$S")
  geraet "$TMP/leer" "$TMP/schluessel-neu"
  ARASUL_ZIEL="$(ziel_s3 sicherung "$S3GEHEIM")" haus setzen >/dev/null
  echo "etwas anderes" >"$FIRMENORDNER_BACKUP_DIR/posix/projects/probe/angebot.txt"
  ARASUL_WIEDERHERSTELLUNGSCODE="$CODE" bash "$DIENST/wiederherstellen.sh" --quelle ziel --firmenordner-bereich probe >>"$ALLES" 2>&1
  pruefe "S3: zurueck auf einem leeren Server" \
    "$(gleich "$(cat "$FIRMENORDNER_BACKUP_DIR/posix/projects/probe/angebot.txt")" "Angebot, Fassung eins")"
  kill "$S3_PID" 2>/dev/null
  wait "$S3_PID" 2>/dev/null
  S3_PID=""
  geraet "$TMP/backups" "$S"
  aus=$(ARASUL_ZIEL="$(ziel_s3 sicherung "$S3GEHEIM")" haus pruefen)
  pruefe "S3: Ziel weg" "$(gleich "$(jq -r .art <<<"$(ergebnis "$aus")")" nicht_erreichbar)" "$(tr '\n' ' ' <<<"$aus")"
elif [ "$TEIL" = s3 ]; then
  echo "uebersprungen: S3 (VERSITYGW fehlt)"
fi

# --- 8. Keine Geheimnisse -------------------------------------------------------------------------
fund=nein
for g in "$(cat "$S")" "${CODE:-nichts-zu-finden}" "$(sed -n 2p "$Z/ssh/zugang")" "${S3GEHEIM:-nichts-zu-finden}"; do
  grep -rqF -- "$g" "$ALLES" "$ZIEL_PROTOKOLL" "$TMP"/backups/*.json "$TMP"/leer/*.json "$TMP"/neu/*.json "$TMP"/leer/*.log 2>/dev/null && fund=ja
done
pruefe "kein Geheimnis in Ausgabe, Protokoll oder Bericht" "$(gleich "$fund" nein)"
pruefe "nach jedem Lauf ist der entschluesselte Zugang weg" \
  "$(gleich "$(find "$ZIEL_SITZUNG_ORT" -mindepth 1 | wc -l | tr -d ' ')" 0)"

echo
echo "$gruen gruen, $rot rot"
if [ "$rot" != 0 ] && [ -s "$Z/ssh/sshd.log" ]; then
  echo "Was das sshd des Ziels zu abgewiesenen Verbindungen sagt:"
  grep -iE 'penalt|drop connection|not allowed|maxstartups|fatal|error' "$Z/ssh/sshd.log" | sort | uniq -c | sort -rn | head -20
fi
[ "$rot" = 0 ]
