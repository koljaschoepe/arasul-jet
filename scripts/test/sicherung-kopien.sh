#!/bin/bash
# =============================================================================
# sicherung-kopien.sh — keine Kopie ohne Frist oder Hinweis (J86, 02.01.2027)
# =============================================================================
# Ausser den Staenden liegen an Firmendaten: die Kopien, die ein Zurueckholen
# vorher anlegt, Staende eines anderen Schluessels und Tagesordner aus alten
# Fassungen. Geprueft wird mit echtem restic und den echten Skripten an
# Wegwerfordnern, ohne Geraet und ohne Docker; `pg_dump`/`psql` sind Attrappen.
#
#   1. Ein Zurueckholen (Paket, App-Datenbank, ganzes Geraet, mit dem Code einer
#      frueheren Installation) legt die Kopie verschluesselt mit dem Schluessel
#      DIESES Geraets an, und sie laesst sich zuruecklesen.
#   2. Vorhandene Kopien im Klartext werden verschluesselt, Inhalt und Zeit
#      bleiben. Ohne Schluessel bleiben sie, nur fuer den Dienst lesbar.
#   3. Nach 90 Tagen entfallen sie, erst angekuendigt. GEGENPROBE: sonst faellt
#      nichts, kein fremder Name, kein anderer Schluessel, kein Tagesordner.
#   4. Die beiden alten Arten stehen mit Alter und Groesse in der Liste und
#      fallen nur ueber `loeschen`, einzeln, mit passendem Kennzeichen und nie
#      ohne eigenen Stand. GEGENPROBE je Art: alles andere steht noch.
#
# Braucht restic (>= 0.16), jq, openssl, GNU find/stat/date.
# Am Mac: brew install restic jq findutils coreutils
#
# Aufruf: bash scripts/test/sicherung-kopien.sh   (BEHALTEN=1 laesst TMP stehen)
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DIENST="$WURZEL/services/backup-service"

for gnu in findutils coreutils; do
  [ -d "/opt/homebrew/opt/$gnu/libexec/gnubin" ] && PATH="/opt/homebrew/opt/$gnu/libexec/gnubin:$PATH"
done
for werkzeug in restic jq openssl sha256sum timeout; do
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
export BACKUP_STAND_RESERVE_MB=1
export STAENDE_SKRIPT="$DIENST/staende.sh"
# shellcheck source=../../services/backup-service/staende.sh
source "$STAENDE_SKRIPT"
# shellcheck source=../../services/backup-service/kopien.sh
source "$DIENST/kopien.sh"

# --- Attrappen --------------------------------------------------------------------
mkdir -p "$TMP/bin" "$TMP/heim"
cat >"$TMP/bin/pg_dump" <<'EOC'
#!/bin/bash
printf -- '-- Attrappe %0200d\n-- Datenbank von jetzt\n--\n-- PostgreSQL database dump complete\n--\n' 0
EOC
# Ja zu jeder Frage („gibt es die Datenbank?“), und jeden Abzug annehmen. Nach
# Apps mit Datenbank gefragt: keine.
cat >"$TMP/bin/psql" <<'EOC'
#!/bin/bash
case "$*" in
  *app_datenbanken*|*pg_database\ WHERE\ datname\ LIKE*) exit 0 ;;
  *-tA*) echo 1 ;;
  *-c*) : ;;
  *) cat >/dev/null ;;
esac
EOC
# Am Mac gibt es kein flock; hier laeuft ohnehin nur einer.
command -v flock >/dev/null 2>&1 || printf '#!/bin/bash\n' >"$TMP/bin/flock"
# Der Datentraeger: ein Ordner, der eine andere Geraetenummer nennt.
cat >"$TMP/bin/stat" <<EOC
#!/bin/bash
case "\$*" in "-c %d "*/stick) echo 4711 ;; *) exec "$(command -v stat)" "\$@" ;; esac
EOC
chmod +x "$TMP"/bin/*
export PATH="$TMP/bin:$PATH"

schluessel_neu() { head -c 20 /dev/urandom | base32 | tr -d '=\n' >"$1"; }

# Ein Geraet: eigener Ordner, eigener Schluessel, eigene Pfade.
geraet() { # name
  G="$TMP/$1"
  B="$G/backups"
  S="$G/schluessel"
  mkdir -p "$B" "$G/apps/probe/1.0.0" "$G/flows"
  echo '# Ablauf' >"$G/flows/probe.md"
  echo 'Fassung im Stand' >"$G/apps/probe/1.0.0/app.json"
  schluessel_neu "$S"
  export BACKUP_STAND_CACHE="$G/cache" BACKUP_ENCRYPT_KEY_FILE="$S" BACKUP_STAND_DB_QUELLE="$G/datenbank"
  sed "s#/backups#$B#g" "$DIENST/backup.sh" >"$G/backup.sh"
  FRIST="$B/kopien_frist.json"
}
umgebung() { # befehl...
  env HOME="$TMP/heim" BACKUP_DIR="$B" POSTGRES_HOST=x POSTGRES_USER=x POSTGRES_DB=x POSTGRES_PASSWORD=x \
    POSTGRES_PASSWORD_FILE=/gibt/es/nicht BACKUP_ENCRYPT=true BACKUP_EXTERN_AN="${EXTERN_AN:-false}" \
    BACKUP_EXTERN_ZIEL="$G/stick" AUSSER_HAUS_SKRIPT=true APPS_BACKUP_DIR="$G/apps" FLOWS_BACKUP_DIR="$G/flows" \
    FIRMENORDNER_BACKUP_DIR="$G/firmenordner" CONFIG_BACKUP_DIR="$G/konfiguration" "$@"
}
lauf() { umgebung "$@" bash "$G/backup.sh" >"$G/lauf.log" 2>&1; }
zurueck() { umgebung bash "$DIENST/wiederherstellen.sh" "$@" >"$G/zurueck.log" 2>&1; }
kopien() { umgebung bash "$DIENST/kopien.sh" "$@" 2>"$G/kopien.err"; }

vor_tagen() { date -d "@$(($(date +%s) - $1 * 86400))" "+${2:-%Y%m%d_%H%M%S}"; }
# Jede Datei unter einem Ordner mit ihrem Inhalt, ohne Berichte und Protokolle.
abbild() { # ordner [ausschluss-regex]
  (cd "$1" && find . -mindepth 2 \( -type f -o -type l \) ! -path './.restic-cache/*' -exec sha256sum {} + 2>/dev/null \
    | sort -k2 | grep -vE "${2:-^$}")
}
angekuendigt_vor() { # tage
  local a=$(($(date +%s) - $1 * 86400))
  jq -nc --argjson a "$a" '{angekuendigt: ($a | todateiso8601), loescht_ab: ($a + 14 * 86400 | todateiso8601), tage: 90}' >"$FRIST"
}
eine_kopie() { find "$B/vor_wiederherstellung" -type f -name "$1" | tail -n1; }
rechte() { stat -c%a "$1"; }
verschluesselt_mit() { # datei schluessel -> laesst sie sich als gzip lesen?
  kopie_verschluesselt "$1" && kopie_lesen "$1" "$2" | gunzip -t 2>/dev/null
}

echo "Keine Kopie ohne Frist oder Hinweis (restic $(restic version | awk '{print $2}'), $(openssl version | cut -d' ' -f1-2))"

# --- 1. Was ein Zurueckholen anlegt --------------------------------------------------
teil_anlegen() {
  geraet anlegen
  lauf
  pruefe "backup.sh laeuft durch" "$(gleich "$(jq -r .status "$B/backup_report.json" 2>/dev/null)" completed)" "$(tail -n 1 "$G/lauf.log")"
  echo 'Fassung von jetzt' >"$G/apps/probe/1.0.0/app.json"
  zurueck --app-paket probe
  pruefe "ein Paket kommt zurueck" "$(gleich "$?|$(cat "$G/apps/probe/1.0.0/app.json")" "0|Fassung im Stand")" "$(tail -n 1 "$G/zurueck.log")"
  K="$(eine_kopie 'paket_probe_vorher_*.tar.gz')"
  pruefe "... die Kopie davor ist verschluesselt und hat 0600" "$(gleich "$(ja verschluesselt_mit "$K" "$S") $(rechte "$K")" "ja 600")"
  pruefe "... und enthaelt, was ersetzt wurde" \
    "$(gleich "$(kopien lesen "$(basename "$K")" | tar -xzO probe/1.0.0/app.json 2>/dev/null)" "Fassung von jetzt")"

  mkdir -p "$B/postgres/apps"
  printf 'SELECT 1;\n' | gzip >"$B/postgres/apps/arasul_app_probe_live_20260901_020000.sql.gz"
  zurueck --app-datenbank arasul_app_probe_live --datei arasul_app_probe_live_20260901_020000.sql.gz
  pruefe "die Daten einer App kommen zurueck" "$(gleich "$?" 0)" "$(tail -n 1 "$G/zurueck.log")"
  K="$(eine_kopie 'arasul_app_probe_live_vorher_*.sql.gz')"
  pruefe "... die Kopie davor ist verschluesselt und laesst sich lesen" \
    "$(gleich "$(ja verschluesselt_mit "$K" "$S") $(rechte "$K") $(kopien lesen "$(basename "$K")" | zcat | grep -c 'Datenbank von jetzt')" "ja 600 1")"

  zurueck
  pruefe "das ganze Geraet kommt zurueck" "$(gleich "$?|$(jq -r .status "$B/wiederherstellung_bericht.json")" "0|fertig")" "$(tail -n 1 "$G/zurueck.log")"
  K="$(eine_kopie 'vorher_*.sql.gz')"
  pruefe "... die Kopie davor ist verschluesselt, der Bericht nennt sie" \
    "$(gleich "$(ja verschluesselt_mit "$K" "$S") $(jq -r .vorher_gesichert "$B/wiederherstellung_bericht.json")" "ja $(basename "$K")")"
  pruefe "nichts unter vor_wiederherstellung/ liegt im Klartext" \
    "$(gleich "$(kopien liste | jq -c '.vor_wiederherstellung | [.anzahl, .unverschluesselt, .tage, .frist]')" '[3,0,90,null]')"
  kopien lesen ../schluessel >/dev/null
  pruefe "gelesen wird nur eine Kopie, kein Pfad" "$(gleich "$?" 1)"
}

# Der Schluessel dieses Geraets ist neu, zurueck geht es mit dem alten Code.
teil_code() {
  geraet code
  lauf
  cp "$S" "$G/frueher"
  schluessel_neu "$S"
  rm -rf "$B/vor_wiederherstellung"
  echo 'Fassung von jetzt' >"$G/apps/probe/1.0.0/app.json"
  ARASUL_WIEDERHERSTELLUNGSCODE="$(cat "$G/frueher")" zurueck --app-paket probe
  pruefe "mit dem Code einer frueheren Installation kommt ein Paket zurueck" \
    "$(gleich "$?|$(cat "$G/apps/probe/1.0.0/app.json")" "0|Fassung im Stand")" "$(tail -n 1 "$G/zurueck.log")"
  K="$(eine_kopie 'paket_probe_vorher_*.tar.gz')"
  pruefe "... die Kopie davor oeffnet der Schluessel dieses Geraets, nicht der fruehere" \
    "$(gleich "$(ja verschluesselt_mit "$K" "$S") $(ja verschluesselt_mit "$K" "$G/frueher")" "ja nein")"
  rm -rf "$B/vor_wiederherstellung" "$S"
  ARASUL_WIEDERHERSTELLUNGSCODE="$(cat "$G/frueher")" zurueck --app-paket probe
  pruefe "ohne Schluessel am Geraet geht es auch" "$(gleich "$?" 0)" "$(tail -n 1 "$G/zurueck.log")"
  K="$(eine_kopie 'paket_probe_vorher_*.tar.gz')"
  pruefe "... die Kopie liest dann nur der Dienst" "$(gleich "$(ja kopie_verschluesselt "$K") $(rechte "$K")" "nein 600")"
  kopien_schuetzen "$B" "$S"
  pruefe "... und sie bleibt, wie sie ist" "$(ja gunzip -t "$K")"
}

# --- 2. und 3. Vorhandene Kopien und die Frist -------------------------------------------
lege_kopie() { # alter_in_tagen vorsilbe endung
  local datei
  datei="$B/vor_wiederherstellung/$2_vorher_$(vor_tagen "$1").$3.gz"
  [ "$2" = geraet ] && datei="$B/vor_wiederherstellung/vorher_$(vor_tagen "$1").$3.gz"
  echo "Inhalt $1 $2" | gzip >"$datei"
  chmod 644 "$datei"
  touch -d "@$(($(date +%s) - $1 * 86400))" "$datei"
}
alter() { # das Alter der Kopien in Tagen, aelteste zuerst
  kopien_liste "$B" | jq -r --argjson jetzt "$(date +%s)" "$STAND_JQ_SEKUNDEN"'
    [.[] | select(.zeit != null) | (($jetzt - (.zeit | sekunden)) / 86400 + 0.1 | floor)] | join(" ")'
}
alte_dinge() { # ein Repo eines anderen Schluessels und Tagesordner, am Geraet
  ALT="staende-00112233445566aa"
  mkdir -p "$B/$ALT/snapshots" "$B/$ALT/data/00" "$B"/postgres/{apps,weekly,monthly} "$B"/{apps,flows,config}/weekly \
    "$B/firmenordner" "$B/wal-archive" "$B/minio" "$B/escrow"
  echo x >"$B/$ALT/config"
  head -c 300000 /dev/urandom >"$B/$ALT/data/00/paket"
  for t in 200 100; do
    echo "$t" >"$B/$ALT/snapshots/s$t"
    touch -d "@$(($(date +%s) - t * 86400))" "$B/$ALT/snapshots/s$t"
  done
  local p
  for p in postgres/arasul_db_20260901_020000.sql.gz postgres/weekly/arasul_db_20260906_020000.sql.gz \
    postgres/monthly/arasul_db_20260801_020000.sql.gz postgres/apps/arasul_app_probe_live_20260901_020000.sql.gz \
    apps/apps_20260901_020000.tar.gz apps/weekly/apps_20260906_020000.tar.gz flows/flows_20260901_020000.tar.gz \
    firmenordner/firmenordner_20261002_020000.tar.gz config/config_20260901_020000.tar.gz \
    wal-archive/wal_20260901_020000.tar.gz minio/documents_20260301_020000.tar.gz \
    escrow/n8n_encryption_key_20260301_020000; do
    echo "$p" >"$B/$p"
  done
  TAGES_ZAHL=12
  ln -s arasul_db_20260901_020000.sql.gz "$B/postgres/arasul_db_latest.sql.gz"
  ln -s apps_20260901_020000.tar.gz "$B/apps/apps_latest.tar.gz"
  # Von Hand dazugelegt: gehoert niemandem ausser dem, der es hingelegt hat.
  echo eigenes >"$B/postgres/export-fuer-pruefer.sql.gz"
}

teil_frist() {
  geraet frist
  mkdir -p "$B/vor_wiederherstellung"
  lege_kopie 200 geraet sql
  lege_kopie 120 arasul_app_probe_live sql
  lege_kopie 91 paket_probe tar
  lege_kopie 89 geraet sql
  lege_kopie 1 paket_probe tar
  echo eigenes >"$B/vor_wiederherstellung/notiz_20200101_000000.sql.gz"
  echo unsinn | gzip >"$B/vor_wiederherstellung/vorher_20261399_250000.sql.gz"
  touch -d '2020-01-01' "$B"/vor_wiederherstellung/{notiz_20200101_000000,vorher_20261399_250000}.sql.gz
  alte_dinge
  # Die Staende davor sind laengst angekuendigt; fuer die Kopien gilt das nicht.
  jq -nc --argjson a "$(($(date +%s) - 20 * 86400))" \
    '{angekuendigt: ($a | todateiso8601), loescht_ab: ($a + 14 * 86400 | todateiso8601), tage: 90}' >"$B/vorher_frist.json"
  K="$(eine_kopie "vorher_$(vor_tagen 89 %Y%m%d)_*.sql.gz")"
  ZEIT="$(stat -c%Y "$K")"
  # Nur was sich aendern darf: die Kopien und der eigene Ordner der Staende. Sein
  # Name haengt am Schluessel, ein Muster darauf traefe je Lauf etwas anderes.
  NEBEN="vor_wiederherstellung/(vorher|paket|arasul)|  \./staende-$(stand_abdruck "$S")/"
  FREMD="$(abbild "$B" "$NEBEN")"

  lauf
  pruefe "der erste Lauf loescht keine Kopie" "$(gleich "$(alter)" "200 120 91 89 1")" "$(alter)"
  pruefe "... und kuendigt an, im Protokoll, mit 14 Tagen Vorlauf" \
    "$(gleich "$(grep -c 'Angekuendigt: ab .* Kopien' "$G/lauf.log") $(jq "$STAND_JQ_SEKUNDEN"'(.loescht_ab | sekunden) - (.angekuendigt | sekunden)' "$FRIST")" "1 $((14 * 86400))")"
  pruefe "... und nennt der Verwaltung Tag und Zahl" \
    "$(gleich "$(jq -c '.vor_wiederherstellung | [.anzahl, .unverschluesselt, .tage, .frist.betroffen, (.aelteste | type)]' "$B/weitere_kopien.json")" '[6,0,90,4,"string"]')" \
    "$(jq -c .vor_wiederherstellung "$B/weitere_kopien.json")"
  pruefe "vorhandene Kopien sind danach verschluesselt, Inhalt und Zeit gleich" \
    "$(gleich "$(ja verschluesselt_mit "$K" "$S") $(kopien lesen "$(basename "$K")" | zcat) $(stat -c%Y "$K") $(rechte "$K")" "ja Inhalt 89 geraet $ZEIT 600")"
  angekuendigt_vor 13
  lauf
  pruefe "einen Tag vor dem angekuendigten Tag steht noch jede" "$(gleich "$(alter)" "200 120 91 89 1")"
  angekuendigt_vor 14
  lauf ARASUL_STAND_ANLASS=vorher ARASUL_STAND_FUER=geraet
  pruefe "ein Lauf vor einer Aenderung raeumt nichts weg" "$(gleich "$(alter)" "200 120 91 89 1")"
  mv "$S" "$S.weg"
  lauf
  pruefe "misslingt die Sicherung, faellt nichts" "$(gleich "$(jq -r .status "$B/backup_report.json")|$(alter)" "partial_failure|200 120 91 89 1")"
  mv "$S.weg" "$S"
  lauf
  pruefe "was aelter als 90 Tage ist, faellt, und nur das" "$(gleich "$(alter)|$(jq .kopien_entfallen "$B/backup_report.json")" "89 1|3")" "$(alter)"
  pruefe "GEGENPROBE: alles andere steht Byte fuer Byte noch da" \
    "$(gleich "$(abbild "$B" "$NEBEN")" "$FREMD")" "$(wc -l <<<"$FREMD") Dateien"
  pruefe "... auch die Kopie mit einer Zeit, die es nicht gibt" "$(ja [ -f "$B/vor_wiederherstellung/vorher_20261399_250000.sql.gz" ])"
  echo 'kaputt{' >"$FRIST"
  lege_kopie 300 geraet sql
  lauf
  pruefe "ist die Ankuendigung unlesbar, faellt nichts, und es wird neu angekuendigt" \
    "$(gleich "$(alter)|$(jq "$STAND_JQ_SEKUNDEN"'(.loescht_ab | sekunden) > now + 13 * 86400' "$FRIST")" "300 89 1|true")"
}

# --- 4. Von Hand ---------------------------------------------------------------------------
eintrag() { kopien liste | jq -c --arg id "$1" '.alte[] | select(.id == $id)'; }
kz() { eintrag "$1" | jq -r .kennzeichen; }
loesche() { # id kennzeichen -> letzte Zeile
  kopien loeschen "$1" "$2" | tail -n1
}

teil_hand() {
  geraet hand
  EXTERN_AN=auto
  alte_dinge
  mkdir -p "$G/stick/arasul-sicherung/20261001" "$G/stick/arasul-sicherung/20261002" \
    "$G/stick/arasul-sicherung/staende-ffeeddccbbaa9988/snapshots" "$G/stick/20261001" "$G/stick/fotos"
  for t in 20261001 20261002; do
    for a in arasul_db_${t}_020000.sql.gz arasul_app_probe_live_${t}_020000.sql.gz firmenordner_${t}_020000.tar.gz; do
      printf 'Salted__%s' "$a" >"$G/stick/arasul-sicherung/$t/$a"
    done
    echo '{}' >"$G/stick/arasul-sicherung/$t/MANIFEST.json"
  done
  printf 'Salted__x' >"$G/stick/20261001/arasul_db_20261001_020000.sql.gz"
  echo privat >"$G/stick/fotos/bild"
  head -c 5000 /dev/urandom >"$G/stick/arasul-sicherung/staende-ffeeddccbbaa9988/snapshots/eins"
  REPO="lokal:$ALT"

  KZ="$(kz "$REPO")"
  pruefe "ohne eigenen Stand laesst sich nichts loeschen" "$(gleich "$(loesche "$REPO" "$KZ")" "ERGEBNIS grund=kein_eigener_stand")"
  lauf ARASUL_STAND_ANLASS=vorher ARASUL_STAND_FUER=geraet
  pruefe "... ein Stand von vor einer Aenderung reicht nicht" "$(gleich "$(loesche "$REPO" "$KZ")" "ERGEBNIS grund=kein_eigener_stand")"
  lauf
  pruefe "die Nacht laeuft durch, auch nach aussen" "$(gleich "$(jq -r '"\(.stand_status) \(.extern_status)"' "$B/backup_report.json")" "ok kopiert")" "$(tail -n 1 "$G/lauf.log")"
  pruefe "die Liste nennt beide Arten, am Geraet und auf dem Datentraeger, den eigenen Schluessel nie" \
    "$(gleich "$(jq -r '[.alte[].id] | sort | join(" ")' "$B/weitere_kopien.json")" "extern:staende-ffeeddccbbaa9988 extern:tagesordner lokal:$ALT lokal:tagesordner")"
  pruefe "... Staende mit Zahl, Alter und Groesse" \
    "$(gleich "$(eintrag "$REPO" | jq -c "$STAND_JQ_SEKUNDEN"'[.anzahl, ((now - (.aeltester | sekunden)) / 86400 | floor), ((now - (.neuester | sekunden)) / 86400 | floor), .bytes > 300000]')" '[2,200,100,true]')"
  pruefe "... Tagesordner mit Zahl, Alter und Groesse" \
    "$(gleich "$(eintrag lokal:tagesordner | jq -c '[.anzahl, .aeltester[0:10], .neuester[0:10], .bytes > 0]')" "[$TAGES_ZAHL,\"2026-03-01\",\"2026-10-02\",true]")" \
    "$(eintrag lokal:tagesordner)"
  lauf
  pruefe "eine weitere Nacht laesst alle vier stehen" "$(gleich "$(jq '.alte | length' "$B/weitere_kopien.json")" 4)"
  ALLES="$(abbild "$B")|$(abbild "$G/stick")"
  EIGENES="lokal:$(basename "$(stand_repo "$B" "$S")")"
  pruefe "das falsche Kennzeichen loescht nichts" "$(gleich "$(loesche "$REPO" 0123456789abcdef)" "ERGEBNIS grund=geaendert")"
  pruefe "... gar keines auch nicht" "$(gleich "$(loesche "$REPO" '')" "ERGEBNIS grund=geaendert")"
  pruefe "das Repo des eigenen Schluessels laesst sich nicht loeschen" "$(gleich "$(loesche "$EIGENES" '')" "ERGEBNIS grund=geaendert")"
  pruefe "ein Pfad ist keine Kennung" "$(gleich "$(loesche 'lokal:../apps' x) $(loesche 'lokal:staende-*' x)" "ERGEBNIS grund=unbekannt ERGEBNIS grund=unbekannt")"
  mv "$G/stick" "$G/abgezogen"
  pruefe "ohne Datentraeger laesst sich dort nichts loeschen" "$(gleich "$(loesche extern:tagesordner x)" "ERGEBNIS grund=kein_datentraeger")"
  mv "$G/abgezogen" "$G/stick"
  pruefe "GEGENPROBE: nach allen Absagen steht alles noch da" "$(gleich "$(abbild "$B")|$(abbild "$G/stick")" "$ALLES")"

  REST="$(abbild "$B" "  \./$ALT/")|$(abbild "$G/stick")"
  pruefe "Staende eines anderen Schluessels: geloescht" "$(ja grep -q '^ERGEBNIS geloescht=2 bytes=' <<<"$(loesche "$REPO" "$(kz "$REPO")")")"
  pruefe "... sonst nichts" "$(gleich "$(ja [ -e "$B/$ALT" ]) $(gleich "$(abbild "$B")|$(abbild "$G/stick")" "$REST")" "nein ja")"
  pruefe "... der Hinweis auf unlesbare aeltere Sicherungen zaehlt sie nicht mehr" \
    "$(gleich "$(jq -c '[.lokal.unlesbar, .extern.unlesbar, .aeltere_unlesbar]' "$B/schluessel_pruefung.json")" '[0,1,1]')"

  REST="$(abbild "$B" '_[0-9]{8}_[0-9]{6}(\.(sql|tar)\.gz)?$|_latest')|$(abbild "$G/stick")"
  pruefe "Tagesordner am Geraet: geloescht" "$(ja grep -q "^ERGEBNIS geloescht=$TAGES_ZAHL bytes=" <<<"$(loesche lokal:tagesordner "$(kz lokal:tagesordner)")")"
  pruefe "... sonst nichts, auch nicht die Datei, die jemand dazugelegt hat" \
    "$(gleich "$(cat "$B/postgres/export-fuer-pruefer.sql.gz") $(gleich "$(abbild "$B")|$(abbild "$G/stick")" "$REST")" "eigenes ja")"
  pruefe "... leere Ordner sind weg" "$(gleich "$(ls -d "$B"/{apps,flows,config,firmenordner,wal-archive,minio,escrow} 2>/dev/null)" "")"

  REST="$(abbild "$B")|$(abbild "$G/stick" '  \./arasul-sicherung/2026100[12]/')"
  pruefe "Tagesordner auf dem Datentraeger: geloescht" "$(ja grep -q '^ERGEBNIS geloescht=6 bytes=' <<<"$(loesche extern:tagesordner "$(kz extern:tagesordner)")")"
  pruefe "... sonst nichts, auch nicht neben arasul-sicherung/" \
    "$(gleich "$(find "$G/stick/arasul-sicherung" -maxdepth 1 -name '2026*' | grep -c .) $(gleich "$(abbild "$B")|$(abbild "$G/stick")" "$REST")" "0 ja")"
  lauf
  pruefe "die naechste Nacht laeuft, und die Liste nennt nur noch, was da ist" \
    "$(gleich "$(jq -r .status "$B/backup_report.json") $(jq -r '[.alte[].id] | join(" ")' "$B/weitere_kopien.json")" "completed extern:staende-ffeeddccbbaa9988")"
  zurueck --probe
  pruefe "der Weg zurueck steht noch" "$(gleich "$?" 0)" "$(tail -n 1 "$G/zurueck.log")"
  mv "$S" "$S.weg"
  pruefe "ohne Schluessel nennt die Liste keinen Stand als fremd" "$(gleich "$(kopien liste | jq '[.alte[] | select(.art == "schluessel")] | length')" 0)"
}

TEILE=(anlegen code frist hand)
PIDS=()
for teil in "${TEILE[@]}"; do
  "teil_$teil" >"$TMP/teil_$teil.aus" 2>&1 &
  PIDS+=("$!")
done
abgebrochen=0
for pid in "${PIDS[@]}"; do wait "$pid" || abgebrochen=$((abgebrochen + 1)); done
for teil in "${TEILE[@]}"; do cat "$TMP/teil_$teil.aus"; done | tee "$TMP/alles.aus"

gruen=$(grep -c '^gruen ' "$TMP/alles.aus")
rot=$(grep -c '^ROT ' "$TMP/alles.aus")
echo
echo "gruen ${gruen}, rot ${rot}"
# Die Zahl steht fest: ein Teil, der mittendrin endet, faellt sonst nicht auf.
[ "$rot" = 0 ] && [ "$abgebrochen" = 0 ] && [ "$gruen" = 50 ]
