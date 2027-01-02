#!/bin/bash
# =============================================================================
# Die Installation zeigt nur Meldungen, die stimmen (J88, 02.01.2027)
# =============================================================================
#   installer-meldungen.sh                             Selbsttest, in der CI bei jedem PR
#   installer-meldungen.sh --ausgabe <datei> <quelle>  die Ausgabe einer echten
#       Installation ohne lokale KI pruefen; <quelle> ist das ausgepackte Artefakt
#       oder sein Archiv, daraus kommt die Fassung, die dastehen muss
#
# Der Selbsttest faehrt die Skripte mit Attrappen, ohne Geraet und ohne Netz. Zu
# jeder Meldung, die weg ist, gehoert die Gegenprobe: der echte Fehler an derselben
# Stelle wird weiter gezeigt.
#
# Rueckgabe 0, wenn alles gruen ist.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
rot=0
pruefe() { # <Beschriftung> <ja|nein> [Hinweis]
  if [ "$2" = ja ]; then printf 'gruen  %s\n' "$1"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
nicht() { if [ "$1" = ja ]; then echo nein; else echo ja; fi; }
hat() { grep -qE -- "$1" <<<"$2"; }

# Was in einer gelungenen Installation ohne lokale KI nie stehen darf.
VERBOTEN=(
  'All bcrypt hash methods failed'
  'Admin hash file not found|admin\.hash'
  'Hash-Generierung fehlgeschlagen|noch nicht abschliessend angelegt'
  'Edge AI Platform|Version 1\.0\.0'
  'CUDA'
  'Modell: .*empfohlen'
  'Jetson-Profil'
  'SyntaxWarning'
  '^\[\] '
)
ausgabe_pruefen() { # <text> <fassung>
  local text muster zeile
  text="$(sed $'s/\x1b\\[[0-9;]*m//g' <<<"$1" | tr '\r' '\n')"
  for muster in "${VERBOTEN[@]}"; do
    zeile="$(grep -m 1 -E -- "$muster" <<<"$text")"
    pruefe "Ausgabe ohne: $muster" "$(ja [ -z "$zeile" ])" "$zeile"
  done
  pruefe "das Banner nennt die Fassung $2" "$(ja grep -qxF "Arasul $2" <<<"$text")"
  pruefe "der Administrator ist angelegt" "$(ja hat 'Administrator erstellt: ' "$text")"
  pruefe "der Kit-Schluessel ist angelegt" "$(ja hat 'Kit-Schluessel angelegt' "$text")"
}
fertig() {
  echo
  if [ "$rot" -eq 0 ]; then echo "Meldungen der Installation: GRUEN"; exit 0; fi
  echo "Meldungen der Installation: ROT, ${rot} Pruefung(en)."
  exit 1
}

if [ "${1:-}" = --ausgabe ]; then
  quelle="${3:?Artefakt fehlt}"
  if [ -d "$quelle" ]; then release="$(cat "$quelle/arasul-release.json")"
  else release="$(tar xzOf "$quelle" --wildcards '*/arasul-release.json')"; fi
  fassung="$(sed -n 's/.*"fassung"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' <<<"$release")"
  ausgabe_pruefen "$(cat "${2:?Datei fehlt}")" "${fassung:?keine Fassung im Artefakt}"
  fertig
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# Aus einem Skript nur die genannten Funktionen: geprueft wird, was ausgeliefert wird.
funktion() { # <datei> <name>...
  local datei="$1" name; shift
  for name in "$@"; do sed -n "/^${name}() {/,/^}/p" "$datei"; done
}
attrappe() { printf '#!/bin/bash\n%s\n' "$2" > "$TMP/bin/$1"; chmod +x "$TMP/bin/$1"; }
mkdir -p "$TMP/bin"

echo "== Die Pruefung selbst =="
gut=$'Arasul 9.9.9\n[SUCCESS] Administrator erstellt: admin\n[SUCCESS] Kit-Schluessel angelegt'
selbst() { (rot=0; ausgabe_pruefen "$1" 9.9.9 >/dev/null; [ "$rot" -eq 0 ]); }
pruefe "eine saubere Ausgabe ist gruen" "$(ja selbst "$gut")"
for zeile in '  [WARN] All bcrypt hash methods failed - hash will be generated on first start' \
  '[] Admin hash file not found - run bootstrap to generate' 'Edge AI Platform - Version 1.0.0' \
  '  RAM: 8 GB | CPU: 4 Kerne | CUDA: 7.2' '  Modell:  gemma4:e4b (empfohlen)' \
  "    x.py:224: SyntaxWarning: invalid escape sequence '\\s'"; do
  pruefe "rot bei: ${zeile:0:60}" "$(nicht "$(ja selbst "$gut"$'\n'"$zeile")")"
done
pruefe "rot bei fremder Fassung" "$(nicht "$(ja selbst "${gut/9.9.9/1.0.0}")")"

echo "== Banner =="
banner() { # <baum>
  (SCRIPT_DIR="$1" GREEN='' NC=''
   source "$WURZEL/scripts/lib/fassung.sh"
   eval "$(funktion "$WURZEL/arasul" show_banner)"; show_banner)
}
mkdir -p "$TMP/artefakt" "$TMP/leer"
echo '{"fassung": "7.8.9", "commit": "abc"}' > "$TMP/artefakt/arasul-release.json"
pruefe "nennt die Fassung des Artefakts" "$(ja grep -qx 'Arasul 7.8.9' <<<"$(banner "$TMP/artefakt")")"
pruefe "ohne bekannte Fassung nur den Namen, keine Zahl" "$(ja grep -qx 'Arasul' <<<"$(cd "$TMP" && banner "$TMP/leer")")"

echo "== Hash im Assistenten =="
hash() { # <PATH>
  (log_debug() { :; }; log_warn() { echo "WARN $1"; }
   eval "$(funktion "$WURZEL/scripts/interactive_setup.sh" generate_bcrypt_hash)"
   PATH="$1" generate_bcrypt_hash geheim 2>&1)
}
mkdir -p "$TMP/nichts"
pruefe "ohne Werkzeug: der Platzhalter, keine Warnung" "$(ja [ "$(hash "$TMP/nichts")" = GENERATE_ON_FIRST_START ])"

echo "== Administrator im Bootstrap =="
mkdir -p "$TMP/boot"
printf 'ADMIN_USERNAME=admin\nADMIN_PASSWORD=Geheim2026x\nADMIN_EMAIL=a@b.de\nADMIN_HASH='"'GENERATE_ON_FIRST_START'"'\n' > "$TMP/boot/.env"
attrappe htpasswd 'exit 1'
attrappe python3 'exit 1'
# Das Backend: liest das Passwort von stdin und kennt nur `bcrypt`.
attrappe docker 'case "$*" in
  *bcryptjs*) exit 1 ;;
  *"require('"'bcrypt'"')"*) [ -e "$TMPPROBE/kaputt" ] && exit 1; printf "\$2b\$12\$%s" "$(cat)" ;;
  *psql*) echo "$*" >> "$TMPPROBE/sql"; cat >/dev/null ;;
esac'
admin() {
  (cd "$TMP/boot" || exit 9
   export TMPPROBE="$TMP" PATH="$TMP/bin:$PATH"
   log_info() { echo "INFO $1"; }; log_success() { echo "GUT $1"; }
   log_warning() { echo "WARNUNG $1"; }; log_error() { echo "FEHLER $1"; }
   eval "$(funktion "$WURZEL/arasul" env_wert init_admin_user)"
   init_admin_user) 2>&1
}
aus="$(admin)"; rc=$?
pruefe "der Hash kommt aus dem Backend, das Konto entsteht" \
  "$([ "$rc" = 0 ] && grep -qF 'admin_hash=$2b$12$Geheim2026x' "$TMP/sql" && echo ja || echo nein)" "$aus"
pruefe "  ohne Warnung" "$(nicht "$(ja hat 'WARNUNG|FEHLER' "$aus")")" "$aus"
rm -f "$TMP/sql"; touch "$TMP/kaputt"
aus="$(admin)"; rc=$?
pruefe "Gegenprobe: kann auch das Backend nicht, steht die Warnung da" \
  "$([ "$rc" != 0 ] && hat 'WARNUNG Hash-Generierung fehlgeschlagen' "$aus" && echo ja || echo nein)" "$aus"
pruefe "  und der Platzhalter kommt nie in die Datenbank" "$(ja [ ! -e "$TMP/sql" ])"

echo "== Startpasswort in der .env (J83) =="
# Ein Server ohne Hash-Werkzeug, eingerichtet vor 0.21.0: das Backend legte den
# Administrator an, das Startpasswort blieb lesbar stehen. Die Datenbank ist eine
# Attrappe: `konten` und `start` nennen, was sie zaehlt.
SELBST="$TMP/selbst"; mkdir -p "$SELBST/scripts/util"
# `sed -i` ohne Endung kennt nur GNU; die Attrappe macht es am Mac gleich.
attrappe sed 'if [ "$1" = -i ]; then shift; /usr/bin/sed "$1" "$2" > "$2.neu" && mv "$2.neu" "$2"; else exec /usr/bin/sed "$@"; fi'
[ -x /usr/bin/sed ] || rm -f "$TMP/bin/sed"
echo 'echo "ERSTAUSGABE $*"' > "$SELBST/scripts/util/erstausgabe.sh"
schritt15() { # <aktualisierung> <fortsetzung> <konten> <startpasswoerter> [zeilen der .env]
  mkdir -p "$SELBST/config/secrets"; printf 'Geheim2026x' > "$SELBST/config/secrets/admin_password"
  printf '%b' "${5:-ADMIN_USERNAME=admin\nADMIN_PASSWORD=Geheim2026x\nPOSTGRES_DB=arasul_db\n}" > "$SELBST/.env"
  (cd "$SELBST" || exit 9
   export PATH="$TMP/bin:$PATH"
   SCRIPT_DIR="$SELBST" AKTUALISIERUNG="$1" FORTSETZUNG="$2" zahl="$3" start="$4"
   log_info() { echo "INFO $1"; }; log_success() { echo "GUT $1"; }
   log_warning() { echo "WARNUNG $1"; }; log_error() { echo "FEHLER $1"; }
   eval "$(funktion "$WURZEL/arasul" env_wert administrator_einrichten redact_plaintext_password)"
   konten() { printf '%s' "$zahl"; }; startpasswoerter() { printf '%s' "$start"; }
   init_admin_user() { echo ANGELEGT; }; init_kit_schluessel() { echo KIT; KIT_SCHLUESSEL=aras_x; }
   erstausgabe_nachlesen() { echo NACHGELESEN; }
   administrator_einrichten; echo "ANZEIGE=${STARTPASSWORT}") 2>&1
}
lesbar() { ja grep -q 'Geheim2026x' "$SELBST/.env" "$SELBST/config/secrets/admin_password"; }
aus="$(schritt15 true false 3 0)"
pruefe "Update: das Startpasswort steht nicht mehr in der .env" "$(nicht "$(lesbar)")" "$aus"
pruefe "  der Rest der .env bleibt" "$(ja [ "$(grep -cE '^(ADMIN_USERNAME=admin|ADMIN_PASSWORD=REDACTED_AFTER_BOOTSTRAP|POSTGRES_DB=arasul_db)$' "$SELBST/.env")" = 3 ])"
pruefe "  die Datei des Docker-Secrets bleibt, aber leer (J78)" "$([ -e "$SELBST/config/secrets/admin_password" ] && [ ! -s "$SELBST/config/secrets/admin_password" ] && echo ja || echo nein)"
pruefe "  das Konto und die Schluessel bleiben, wie sie sind" "$(nicht "$(ja hat 'ANGELEGT|KIT|ERSTAUSGABE' "$aus")")" "$aus"
pruefe "  und niemand bekommt das alte Passwort gezeigt" "$(ja hat '^ANZEIGE=$' "$aus")" "$aus"
aus="$(schritt15 true false 3 0 'ADMIN_PASSWORD=Geheim2026x\nADMIN_PASSWORD=REDACTED_AFTER_BOOTSTRAP\n')"
pruefe "Update: auch eine zweite, aeltere Zeile wird geraeumt" "$(nicht "$(lesbar)")" "$aus"
aus="$(schritt15 true false 3 0 'ADMIN_PASSWORD=REDACTED_AFTER_BOOTSTRAP\n')"
pruefe "Update: steht es nur noch im Docker-Secret, geht es auch dort weg (J78)" "$(nicht "$(lesbar)")" "$aus"
aus="$(schritt15 true false '' '')"
pruefe "Gegenprobe: schweigt die Datenbank, bleibt alles stehen" \
  "$([ "$(lesbar)" = ja ] && hat WARNUNG "$aus" && ! hat ANGELEGT "$aus" && echo ja || echo nein)" "$aus"
aus="$(schritt15 true false 0 0)"
pruefe "ohne ein Konto wird der Administrator angelegt, dann geraeumt" \
  "$(hat ANGELEGT "$aus" && hat 'ERSTAUSGABE.*Geheim2026x.*aras_x' "$aus" && nicht "$(lesbar)")" "$aus"
aus="$(schritt15 true true 1 1)"
pruefe "fortgesetzte Erstinstallation, das Startpasswort gilt noch: wie beim ersten Mal" \
  "$(hat ANGELEGT "$aus" && hat 'ERSTAUSGABE.*Geheim2026x.*aras_x' "$aus" && nicht "$(lesbar)")" "$aus"
aus="$(schritt15 true true 1 0)"
pruefe "fortgesetzt, das Passwort ist schon gewaehlt: nur der Schluessel" \
  "$(hat 'ERSTAUSGABE.*aras_x' "$aus" && ! hat 'ANGELEGT|Geheim2026x' "$aus" && nicht "$(lesbar)")" "$aus"
aus="$(schritt15 false false 1 1)"
pruefe "Erstinstallation wie bisher" "$(hat ANGELEGT "$aus" && hat KIT "$aus" && nicht "$(lesbar)")" "$aus"
pruefe "ein selbst gewaehltes Passwort ersetzt der Bootstrap nie" \
  "$(ja grep -q 'WHERE admin_users.passwort_vom_admin;' <<<"$(funktion "$WURZEL/arasul" init_admin_user)")"
rm -f "$TMP/bin/sed"

echo "== validate-config =="
mkdir -p "$TMP/v/scripts/validate" "$TMP/v/scripts/lib" "$TMP/v/config/secrets" "$TMP/v/config/traefik/dynamic"
cp "$WURZEL/scripts/validate/validate-config.sh" "$TMP/v/scripts/validate/"
cp "$WURZEL/scripts/lib/logging.sh" "$WURZEL/scripts/lib/lokale-ki.sh" "$TMP/v/scripts/lib/"
echo 'http: {}' > "$TMP/v/config/traefik/dynamic/middlewares.yml"; echo x > "$TMP/v/config/secrets/jwt_secret"
env_gut() {
  printf '%s\n' POSTGRES_USER=arasul POSTGRES_PASSWORD=lang-genug-und-zufaellig-1 POSTGRES_DB=arasul_db \
    POSTGRES_HOST=postgres-db POSTGRES_PORT=5432 POSTGRES_MAX_CONNECTIONS=200 ADMIN_USERNAME=admin \
    ADMIN_PASSWORD=AbnahmeCi2026x ADMIN_EMAIL=admin@arasul.local ARASUL_LOKALE_KI=nein COMPOSE_PROFILES= \
    JWT_SECRET=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef JWT_EXPIRY=24h BUILD_HASH=abc LOG_LEVEL=INFO SYSTEM_NAME=arasul NODE_ENV=production
}
# `stat -c` gibt es am Mac nicht; die Rechte sind hier nicht die Frage.
mkdir -p "$TMP/stat"; printf '#!/bin/bash\necho 600\n' > "$TMP/stat/stat"; chmod +x "$TMP/stat/stat"
validiere() { (cd "$TMP/v" && env -u LOG_PREFIX PATH="$TMP/stat:$PATH" bash scripts/validate/validate-config.sh 2>&1); }
env_gut > "$TMP/v/.env"; chmod 600 "$TMP/v/.env"
aus="$(validiere)"; rc=$?
pruefe "vor dem Anlegen des Administrators: kein Wort ueber seinen Hash" \
  "$([ "$rc" = 0 ] && ! hat '[Hh]ash' "$aus" && echo ja || echo nein)" "$aus"
pruefe "jede Zeile traegt ihren Absender" "$(ja [ "$(grep -c '^\[\]' <<<"$aus")$(grep -c '^\[CONFIG\]' <<<"$aus" | sed 's/^[1-9].*/x/')" = 0x ])"
env_gut | sed 's/^POSTGRES_PORT=.*/POSTGRES_PORT=999999/' > "$TMP/v/.env"
aus="$(validiere)"; rc=$?
pruefe "Gegenprobe: ein falscher Port haelt an und steht da" \
  "$([ "$rc" != 0 ] && hat 'POSTGRES_PORT has invalid port number' "$aus" && echo ja || echo nein)" "$aus"

echo "== Pakete =="
paket() {
  (export PATH="$TMP/bin:$PATH" ARASUL_PROTOKOLL="$TMP/protokoll"
   source "$WURZEL/scripts/lib/paket.sh"; paket_installieren fail2ban 2>&1)
}
attrappe apt-get 'case "$*" in *install*) echo "x.py:1: SyntaxWarning: invalid escape sequence" >&2 ;; esac'
aus="$(paket)"; rc=$?
pruefe "fremde Hinweise nicht auf dem Bildschirm" "$([ "$rc" = 0 ] && ! hat SyntaxWarning "$aus" && echo ja || echo nein)" "$aus"
pruefe "  aber im Protokoll" "$(ja grep -q SyntaxWarning "$TMP/protokoll")"
attrappe apt-get 'case "$*" in *install*) echo "E: Unable to locate package fail2ban" >&2; exit 100 ;; esac'
aus="$(paket)"; rc=$?
pruefe "Gegenprobe: scheitert es, steht der Grund auf dem Bildschirm" \
  "$([ "$rc" = 100 ] && hat 'E: Unable to locate' "$aus" && echo ja || echo nein)" "$aus"
fertig
