#!/bin/bash
# =============================================================================
# Wiederholbar, und niemand wird ausgesperrt (J72, 31.12.2026)
# =============================================================================
# Die Regeln, ohne Server und ohne Docker:
#
#   1. Wann eine Erstinstallation als liegengeblieben gilt, und wann ein Geraet in
#      Betrieb ist, dem kein Update ungefragt SSH umlegt.
#   2. Was als Beleg am neuen SSH-Port zaehlt und was nicht.
#   3. Kein Skript zerlegt die TEXTausgabe von `docker compose config` oder `ps`:
#      Compose 5 ordnet sie anders als die 2er-Reihe.
#
# Der echte Lauf ist `haertung-vm.sh`.
# Aufruf: bash scripts/test/installation-wiederholbar.sh
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$WURZEL" || exit 1
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FEHLER=0
gleich() { # name erwartet bekommen
  if [ "$2" = "$3" ]; then printf '   ok    %s\n' "$1"; else
    printf '   FEHLT %s\n      erwartet: %s\n      bekommen: %s\n' "$1" "$2" "$3"; FEHLER=1
  fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }

echo "1. Liegengeblieben oder in Betrieb?"
mkdir "$TMP/bin"
cat > "$TMP/bin/docker" <<'SH'
#!/bin/bash
[ "$1 $2" = "volume ls" ] && cat "$VOLUMES"
exit 0
SH
chmod +x "$TMP/bin/docker"
export PATH="$TMP/bin:$PATH" VOLUMES="$TMP/volumes"
# shellcheck source=scripts/lib/installation.sh
source scripts/lib/installation.sh
G="$TMP/geraet"; mkdir "$G"; : > "$VOLUMES"
gleich "ein leerer Ordner ist nicht liegengeblieben" nein "$(ja erstinstallation_offen "$G")"
echo 'ADMIN_PASSWORD=geheim' > "$G/.env"
gleich "ohne Zettel, Startpasswort im Klartext, keine Datenbank" ja "$(ja erstinstallation_offen "$G")"
echo arasul-platform_arasul-postgres > "$VOLUMES"
gleich "ohne Zettel, mit Datenbank: ein Geraet in Betrieb" nein "$(ja erstinstallation_offen "$G")"
erstinstallation_beginnen "$G"
gleich "mit Zettel, auch mit Datenbank" ja "$(ja erstinstallation_offen "$G")"
touch -t 202601010000 "$G/$ARASUL_ERSTINSTALLATION"
gleich "ein Zettel von vor Monaten gilt nicht" nein "$(ja erstinstallation_offen "$G")"
: > "$VOLUMES"
gleich "  auch nicht ohne Datenbank" nein "$(ja erstinstallation_offen "$G")"
erstinstallation_beginnen "$G"; erstinstallation_fertig "$G"
echo 'ADMIN_PASSWORD=__REDACTED_AFTER_BOOTSTRAP__' > "$G/.env"
gleich "fertig: der Zettel ist weg, das Passwort auch" nein "$(ja erstinstallation_offen "$G")"
umzug=nein
for p in "${ARASUL_ZUSTAND[@]}"; do case "$ARASUL_ERSTINSTALLATION" in "$p"/*) umzug=ja ;; esac; done
gleich "der Zettel zieht mit in den naechsten Fassungsordner" ja "$umzug"

echo "2. Der Beleg am neuen Port"
# shellcheck source=scripts/security/ssh-umzug.sh
source scripts/security/ssh-umzug.sh
beleg() { ssh_beleg 2222 arasul; }
VON='Connection from 198.51.100.7 port 50000 on 203.0.113.10 port'
AN='Accepted publickey for arasul from 198.51.100.7 port 50000 ssh2: ED25519 SHA256:x'
gleich "eine Anmeldung ueber den neuen Port" 198.51.100.7 "$(printf '%s\n' "$VON 2222 rdomain \"\"" "$AN" | beleg)"
gleich "eine ueber IPv6" 2001:db8::7 "$(printf '%s\n' 'Connection from 2001:db8::7 port 50000 on 2001:db8::10 port 2222 rdomain ""' \
  'Accepted publickey for arasul from 2001:db8::7 port 50000 ssh2: x' | beleg)"
gleich "eine ueber den alten Port zaehlt nicht" "" "$(printf '%s\n' "$VON 22 rdomain \"\"" "$AN" | beleg)"
gleich "nur angeklopft zaehlt nicht" "" "$(printf '%s\n' "$VON 2222 rdomain \"\"" \
  'Connection closed by authenticating user arasul 198.51.100.7 port 50000 [preauth]' | beleg)"
gleich "ein anderer Benutzer zaehlt nicht" "" "$(printf '%s\n' "$VON 2222 rdomain \"\"" "${AN/for arasul/for root}" | beleg)"
gleich "vom Server selbst zaehlt nicht" "" "$(printf '%s\n' 'Connection from 127.0.0.1 port 50000 on 127.0.0.1 port 2222 rdomain ""' \
  'Accepted publickey for arasul from 127.0.0.1 port 50000 ssh2: x' | beleg)"
gleich "  auch nicht ueber seine eigene Adresse" "" "$(printf '%s\n' 'Connection from 203.0.113.10 port 50000 on 203.0.113.10 port 2222 rdomain ""' \
  'Accepted publickey for arasul from 203.0.113.10 port 50000 ssh2: x' | beleg)"
gleich "ein vorgetaeuschter Benutzername zaehlt nicht" "" "$(printf '%s\n' "$VON 2222 rdomain \"\"" \
  "Invalid user $AN from 198.51.100.7 port 50000" | beleg)"

echo "3. Compose nur als JSON"
# `ps` als Text darf man anzeigen, nur nicht durchsuchen. `--services`, `-q` und
# `--format` haben in beiden Reihen dieselbe Form.
MUSTER='compose[^|]*[[:space:]](config|ps)([[:space:]][^|]*)?\|[[:space:]]*(grep|awk|sed|python3?)|(grep|awk|sed).*<<<"?\$\(docker compose[^|)]*[[:space:]](config|ps)[^|]*$'
zerleger() { grep -rnE "$MUSTER" -I "$@" | grep -vE -- '--(services|format|volumes|images|profiles|quiet)|(ps|config) -a?q|installation-wiederholbar\.sh|^[^:]+:[0-9]+:[[:space:]]*#'; }
gleich "kein Skript sucht in der Textausgabe" "" "$(zerleger arasul install.sh scripts .github)"
mkdir "$TMP/alt"
cat > "$TMP/alt/a.sh" <<'SH'
docker compose config 2>/dev/null | grep -A 30 "^  $1:"
if grep -q "Up" <<<"$(docker compose ps dashboard-backend 2>/dev/null)"; then :; fi
SH
gleich "  und die Pruefung faengt die beiden alten Stellen" 2 "$(zerleger "$TMP/alt" | grep -c .)"

echo
if [ "$FEHLER" -eq 0 ]; then echo "Wiederholbar: GRUEN"; else echo "Wiederholbar: ROT"; fi
exit "$FEHLER"
