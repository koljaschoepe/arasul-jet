#!/bin/bash
# =============================================================================
# sicherung-vorher-frist.sh — Staende davor haben eine Frist (J80, 02.01.2027)
# =============================================================================
# Ein Stand von vor einem Zurueckholen, Live-Schalten oder Einspielen (Tag
# `vorher`) entfaellt nach 90 Tagen. Geprueft wird mit echtem restic und dem
# echten `backup.sh` an Wegwerfordnern, ohne Geraet und ohne Docker: nur die
# Pfade unter /backups zeigen hierher, und `pg_dump`/`psql` sind Attrappen.
#
#   1. Ein Geraet, das schon lange laeuft: der erste Lauf loescht nichts und
#      kuendigt an, ebenso jeder weitere, bis der angekuendigte Tag da ist.
#   2. Danach faellt, was aelter als 90 Tage ist, und nur das. Die Naechte
#      bleiben bei 7/12/60, ein Lauf vor einer Aenderung raeumt nichts weg.
#   3. Ein neues Geraet kuendigt an, bevor der erste Stand faellig wird.
#   4. Ohne gueltige Ankuendigung faellt nichts: kaputte Datei, Zeitpunkt in der
#      Zukunft, kuerzere Frist, nicht beschreibbar.
#   5. Ist das Ziel voll, bleibt der juengste Weg zurueck, solange seine Frist
#      laeuft, und der neueste Stand sowieso.
#
# Braucht restic (>= 0.16), jq, GNU find/stat/date.
# Am Mac: brew install restic jq findutils coreutils
#
# Aufruf: bash scripts/test/sicherung-vorher-frist.sh   (BEHALTEN=1 laesst TMP stehen)
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DIENST="$WURZEL/services/backup-service"

for gnu in findutils coreutils; do
  [ -d "/opt/homebrew/opt/$gnu/libexec/gnubin" ] && PATH="/opt/homebrew/opt/$gnu/libexec/gnubin:$PATH"
done
for werkzeug in restic jq sha256sum timeout; do
  if ! command -v "$werkzeug" >/dev/null 2>&1; then
    echo "FEHLT: $werkzeug"
    exit 1
  fi
done

TMP="$(mktemp -d)"
aufraeumen() { chmod -R u+rwx "$TMP" 2>/dev/null; rm -rf "$TMP"; }
trap aufraeumen EXIT
[ -n "${BEHALTEN:-}" ] && trap - EXIT && echo "TMP=$TMP"

pruefe() {
  if [ "$2" = ja ]; then
    printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else
    printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"
  fi
}
ja() { if "$@"; then echo ja; else echo nein; fi; }
gleich() { if [ "$1" = "$2" ]; then echo ja; else echo nein; fi; }

export TZ=Europe/Berlin
B="$TMP/backups"
export BACKUP_STAND_CACHE="$TMP/cache"
export BACKUP_ENCRYPT_KEY_FILE="$TMP/schluessel"
export BACKUP_STAND_DB_QUELLE="$TMP/arasul/datenbank"
export BACKUP_STAND_RESERVE_MB=1
export STAENDE_SKRIPT="$DIENST/staende.sh"
mkdir -p "$B" "$TMP/arasul/flows" "$TMP/bin" "$TMP/heim"
head -c 20 /dev/urandom | base32 | tr -d '=\n' >"$BACKUP_ENCRYPT_KEY_FILE"
echo '# Ablauf' >"$TMP/arasul/flows/probe.md"
# shellcheck source=../../services/backup-service/staende.sh
source "$STAENDE_SKRIPT"
S="$BACKUP_ENCRYPT_KEY_FILE"
FRIST="$B/vorher_frist.json"
# Teile mit eigenem Repo, nebeneinander: restic rechnet je Aufruf einen
# Schluessel aus, nacheinander dauert das am Mac ueber zwei Minuten.
TEILE=()

# --- backup.sh, nur mit anderen Pfaden -------------------------------------------
sed "s#/backups#$B#g" "$DIENST/backup.sh" >"$TMP/backup.sh"
cat >"$TMP/bin/pg_dump" <<'EOC'
#!/bin/bash
printf -- '-- Attrappe %0200d\n--\n-- PostgreSQL database dump complete\n--\n' 0
EOC
printf '#!/bin/bash\n' >"$TMP/bin/psql"
# Am Mac gibt es kein flock; hier laeuft ohnehin nur einer.
command -v flock >/dev/null 2>&1 || printf '#!/bin/bash\n' >"$TMP/bin/flock"
chmod +x "$TMP"/bin/*
lauf() { # [Umgebung...]
  env PATH="$TMP/bin:$PATH" HOME="$TMP/heim" POSTGRES_HOST=x POSTGRES_USER=x POSTGRES_DB=x POSTGRES_PASSWORD=x \
    POSTGRES_PASSWORD_FILE=/gibt/es/nicht BACKUP_ENCRYPT=true BACKUP_EXTERN_AN=false AUSSER_HAUS_SKRIPT=true \
    APPS_BACKUP_DIR="$TMP/arasul/apps" FLOWS_BACKUP_DIR="$TMP/arasul/flows" \
    FIRMENORDNER_BACKUP_DIR="$TMP/arasul/firmenordner" CONFIG_BACKUP_DIR="$TMP/arasul/konfiguration" \
    "$@" bash "$TMP/backup.sh" >"$TMP/lauf.log" 2>&1
}

vor_tagen() { date -d "@$(($(date +%s) - $1 * 86400))" '+%Y-%m-%d %H:%M:%S'; }
lege_an() { # repo alter_in_tagen [vorher]
  local tags=(--tag arasul)
  [ "${3:-}" = vorher ] && tags+=(--tag vorher --tag fuer:live:probe)
  stand_restic "$1" "$S" backup -q --host arasul "${tags[@]}" --time "$(vor_tagen "$2")" "$TMP/arasul/flows" >/dev/null 2>&1
}
# Das Alter in Tagen, aelteste zuerst; mit `vorher` nur die Staende davor.
alter() { # repo vorher|normal
  stand_liste "$1" "$S" | jq -r --argjson jetzt "$(date +%s)" --arg art "$2" "$STAND_JQ_SEKUNDEN"'
    [.[] | select(.vorher == ($art == "vorher")) | (($jetzt - (.zeit | sekunden)) / 86400 | floor)] | join(" ")'
}
# Die Ankuendigung so, als waere sie vor $1 Tagen geschrieben worden.
angekuendigt_vor() { # tage [frist_in_tagen]
  local a=$(($(date +%s) - $1 * 86400))
  jq -nc --argjson a "$a" --argjson t "${2:-90}" '{angekuendigt: ($a | todateiso8601), loescht_ab: ($a + 14 * 86400 | todateiso8601), tage: $t}' >"$FRIST"
}

echo "Die Frist der Staende davor (restic $(restic version | awk '{print $2}'), jq $(jq --version))"

teil_angaben() {
  pruefe "Zeiten mit Zeitzone, Bruchteilen und Unsinn" \
    "$(gleich "$(jq -nc "$STAND_JQ_SEKUNDEN"'["2027-01-02T03:00:00.123456789+01:00", "2027-01-02T02:00:00Z", "2027-01-01T20:30:00-05:30", "gestern", null] | map(sekunden)')" '[1798855200,1798855200,1798855200,null,null]')"
  pruefe "die Frist ist 90 Tage, auch bei einer unlesbaren Angabe" \
    "$(gleich "$STAND_VORHER_TAGE $(BACKUP_STAND_VORHER_TAGE=0 bash -c 'source "$STAENDE_SKRIPT"; echo "$STAND_VORHER_TAGE"') $(BACKUP_STAND_VORHER_TAGE=bald bash -c 'source "$STAENDE_SKRIPT"; echo "$STAND_VORHER_TAGE"')" "90 90 90")"
}

# --- 1. Ein Geraet, das schon lange laeuft -------------------------------------------
teil_geraet() {
  REPO="$(stand_repo "$B" "$S")"
  stand_anlegen "$REPO" "$S"
  for t in 200 120 91 89 1; do lege_an "$REPO" "$t" vorher; done
  for t in 150 3 2 1; do lege_an "$REPO" "$t"; done
  ALLE="200 120 91 89 1"

  lauf
  pruefe "backup.sh laeuft durch" "$(gleich "$(jq -r .status "$B/backup_report.json" 2>/dev/null)" completed)" "$(tail -n 1 "$TMP/lauf.log")"
  pruefe "der erste Lauf loescht keinen Stand davor" "$(gleich "$(alter "$REPO" vorher)" "$ALLE")" "$(alter "$REPO" vorher)"
  pruefe "... und kuendigt an, im Protokoll" "$(ja grep -q 'Angekuendigt: ab ' "$TMP/lauf.log")"
  pruefe "... mit 14 Tagen Vorlauf" \
    "$(gleich "$(jq "$STAND_JQ_SEKUNDEN"'(.loescht_ab | sekunden) - (.angekuendigt | sekunden)' "$FRIST")" $((14 * 86400)))" "$(cat "$FRIST")"
  pruefe "staende.json nennt Frist, Tag und wie viele es trifft" \
    "$(gleich "$(jq -c '[.aufbewahrung.vorher_tage, .vorher_frist.betroffen, (.vorher_frist.loescht_ab | type)]' "$B/staende.json")" '[90,4,"string"]')" \
    "$(jq -c .vorher_frist "$B/staende.json")"
  ERSTE="$(cat "$FRIST")"
  lauf
  pruefe "der zweite Lauf loescht auch nichts und kuendigt nicht neu an" \
    "$(gleich "$(alter "$REPO" vorher)|$(cat "$FRIST")" "$ALLE|$ERSTE")"
  angekuendigt_vor 13
  lauf
  pruefe "einen Tag vor dem angekuendigten Tag steht noch jeder" "$(gleich "$(alter "$REPO" vorher)" "$ALLE")"

  # --- 2. Der angekuendigte Tag ist da ---------------------------------------------------
  angekuendigt_vor 14
  NAECHTE="$(stand_liste "$REPO" "$S" | jq -c '[.[] | select(.vorher | not) | .id]')"
  lauf ARASUL_STAND_ANLASS=vorher ARASUL_STAND_FUER=live:probe
  pruefe "ein Lauf vor einer Aenderung raeumt nichts weg" "$(gleich "$(alter "$REPO" vorher)" "$ALLE 0")"
  pruefe "... und die Frist steht danach noch in staende.json" "$(gleich "$(jq '.aufbewahrung.vorher_tage' "$B/staende.json")" 90)"
  lauf
  pruefe "was aelter als 90 Tage ist, faellt, und nur das" "$(gleich "$(alter "$REPO" vorher)" "89 1 0")" "$(alter "$REPO" vorher)"
  pruefe "... gezaehlt im Bericht" "$(gleich "$(jq .staende_vorher_entfallen "$B/backup_report.json")" 3)" "$(grep Aufbewahrung: "$TMP/lauf.log")"
  pruefe "... und weg aus staende.json" "$(gleich "$(jq '[.staende[] | select(.vorher)] | length' "$B/staende.json")" 3)"
  pruefe "die Naechte trifft die Frist nicht, auch nicht die aelteste" \
    "$(gleich "$(alter "$REPO" normal | cut -d' ' -f1)" 150)" "$(alter "$REPO" normal), vorher $(jq length <<<"$NAECHTE")"
  lauf
  pruefe "der naechste Lauf findet nichts mehr" \
    "$(gleich "$(alter "$REPO" vorher)|$(jq .staende_vorher_entfallen "$B/backup_report.json")" "89 1 0|0")"
  pruefe "das Repo ist heil" "$(stand_restic "$REPO" "$S" check --read-data >/dev/null 2>&1 && echo ja || echo nein)"

}

# --- 3. Ein neues Geraet ------------------------------------------------------------------
teil_ankuendigung() {
  FRIST="$TMP/neu/vorher_frist.json"
  NEU="$TMP/neu/staende-probe"
  stand_anlegen "$NEU" "$S"
  lege_an "$NEU" 75 vorher
  lege_an "$NEU" 0
  stand_aufbewahren "$NEU" "$S" "$FRIST"
  pruefe "nichts ist bald faellig: keine Ankuendigung" "$(ja [ ! -e "$FRIST" ])"
  lege_an "$NEU" 77 vorher
  stand_aufbewahren "$NEU" "$S" "$FRIST" >/dev/null
  pruefe "13 Tage bevor der erste faellig ist, steht sie da" "$(ja [ -s "$FRIST" ])"

  # --- 4. Ohne gueltige Ankuendigung faellt nichts --------------------------------------------
  lege_an "$NEU" 300 vorher
  unangetastet() { # was
    stand_aufbewahren "$NEU" "$S" "$FRIST" >/dev/null 2>&1
    pruefe "$1: nichts faellt, neu angekuendigt" \
      "$(gleich "$(alter "$NEU" vorher)|$(jq "$STAND_JQ_SEKUNDEN"'(.loescht_ab | sekunden) > now + 13 * 86400' "$FRIST" 2>/dev/null)" "300 77 75|true")"
}
echo 'kaputt{' >"$FRIST"; unangetastet "die Datei ist unlesbar"
: >"$FRIST"; unangetastet "die Datei ist leer"
angekuendigt_vor -400; unangetastet "angekuendigt in der Zukunft (die Uhr ging falsch)"
angekuendigt_vor 400 365; unangetastet "angekuendigt war eine laengere Frist"
rm -f "$FRIST"
stand_aufbewahren "$NEU" "$S" "$TMP/gibt/es/nicht.json" >/dev/null 2>&1
pruefe "laesst sie sich nicht schreiben, faellt nichts, und es wird gemeldet" "$(gleich "$?|$(alter "$NEU" vorher)" "1|300 77 75")"
stand_aufbewahren "$NEU" "$S"
pruefe "ohne Ankuendigungsdatei (Datentraeger, ausser Haus) gilt keine Frist" "$(gleich "$(alter "$NEU" vorher)" "300 77 75")"

}

# --- 5. Das Ziel ist voll -------------------------------------------------------------------
teil_voll() {
  VOLL="$TMP/voll/staende-probe"
  stand_anlegen "$VOLL" "$S"
  for t in 60 40; do lege_an "$VOLL" "$t" vorher; done
  for t in 50 20 10; do lege_an "$VOLL" "$t"; done
  while stand_aeltesten_nehmen "$VOLL" "$S" >/dev/null; do :; done
  pruefe "es bleiben der juengste Weg zurueck und der neueste Stand" \
    "$(gleich "$(alter "$VOLL" vorher)|$(alter "$VOLL" normal)" "40|10")" "$(alter "$VOLL" vorher) und $(alter "$VOLL" normal)"
  ALT="$TMP/alt/staende-probe"
  stand_anlegen "$ALT" "$S"
  lege_an "$ALT" 95 vorher
  for t in 20 10; do lege_an "$ALT" "$t"; done
  while stand_aeltesten_nehmen "$ALT" "$S" >/dev/null; do :; done
  pruefe "nach seiner Frist ist er nicht mehr geschuetzt" "$(gleich "$(alter "$ALT" vorher)|$(alter "$ALT" normal)" "|10")"
}

for teil in angaben geraet ankuendigung voll; do
  "teil_$teil" >"$TMP/teil_$teil.aus" 2>&1 &
  TEILE+=("$!")
done
abgebrochen=0
for pid in "${TEILE[@]}"; do wait "$pid" || abgebrochen=$((abgebrochen + 1)); done
for teil in angaben geraet ankuendigung voll; do cat "$TMP/teil_$teil.aus"; done | tee "$TMP/alles.aus"

gruen=$(grep -c '^gruen ' "$TMP/alles.aus")
rot=$(grep -c '^ROT ' "$TMP/alles.aus")
echo
echo "gruen ${gruen}, rot ${rot}"
# Die Zahl steht fest: ein Teil, der mittendrin endet, faellt sonst nicht auf.
[ "$rot" = 0 ] && [ "$abgebrochen" = 0 ] && [ "$gruen" = 27 ]
