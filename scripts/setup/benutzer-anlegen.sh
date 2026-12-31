#!/bin/bash
# =============================================================================
# Der Benutzer mit UID 1000 auf einem frischen Mietserver (J69, 31.12.2026)
# =============================================================================
# Ein gemieteter Server kommt oft nur mit `root`. Alle Container laufen als UID
# 1000, also braucht es diesen Benutzer. Dieses Skript greift ausserhalb des
# Arasul-Ordners ein und laeuft deshalb nur auf ausdruecklichen Wunsch:
# `./install.sh --benutzer-anlegen`, oder nach dem Ja auf die Frage.
#
#   1. Benutzer mit UID 1000 (Vorgabe `arasul`); gibt es ihn schon, bleibt er.
#   2. Gruppe `docker`, und sudo ohne Passwort: das Konto hat kein Passwort, und
#      der Installer schreibt systemd-Einheiten. Wer in der Gruppe `docker` ist,
#      hat root ohnehin.
#   3. Die SSH-Schluessel von root, wenn er noch keine hat. Ohne sie sperrte die
#      SSH-Haertung (nur Schluessel, kein root) jeden aus.
#   4. Der Arasul-Ordner zieht in seinen Heimatordner um: /root darf er nicht
#      lesen.
#
# Aufruf (als root): benutzer-anlegen.sh <arasul-ordner>
# Letzte Zeile auf stdout: "<benutzer> <heimatordner> <neuer arasul-ordner>".
# =============================================================================
set -euo pipefail

WURZEL="$(cd "${1:?Aufruf: benutzer-anlegen.sh <arasul-ordner>}" && pwd)"
[ "$(id -u)" -eq 0 ] || { echo "Das braucht root." >&2; exit 1; }
sagen() { echo "$*" >&2; }

name="$(getent passwd 1000 | cut -d: -f1 || true)"
if [ -z "$name" ]; then
  name=arasul
  if getent passwd "$name" >/dev/null; then
    sagen "Den Benutzer ${name} gibt es schon, aber nicht mit UID 1000. Bitte umbenennen: usermod -l <neuer-name> ${name}"
    exit 1
  fi
  if getent group "$name" >/dev/null; then
    useradd -m -u 1000 -g "$name" -s /bin/bash "$name"
  else
    useradd -m -u 1000 -s /bin/bash "$name"
  fi
  sagen "Benutzer ${name} angelegt (UID 1000)"
fi
heim="$(getent passwd "$name" | cut -d: -f6)"
gruppe="$(id -gn "$name")"

usermod -aG docker "$name"
sagen "${name} darf Docker benutzen"

if command -v sudo >/dev/null 2>&1; then
  if ! runuser -u "$name" -- sudo -n true 2>/dev/null; then
    regel="$(mktemp)"
    printf '%s ALL=(ALL) NOPASSWD:ALL\n' "$name" > "$regel"
    visudo -cf "$regel" >/dev/null
    install -m 0440 "$regel" /etc/sudoers.d/90-arasul
    rm -f "$regel"
    sagen "${name} darf sudo ohne Passwort (/etc/sudoers.d/90-arasul)"
  fi
else
  sagen "sudo fehlt: apt-get install -y sudo, dann diesen Schritt wiederholen."
  exit 1
fi

if [ ! -s "${heim}/.ssh/authorized_keys" ] && [ -s /root/.ssh/authorized_keys ]; then
  # Manche Anbieter lassen root nur einen Hinweis ausgeben (`command="echo ..."`).
  # Der Schluessel dahinter ist trotzdem der des Menschen.
  install -d -m 0700 -o "$name" -g "$gruppe" "${heim}/.ssh"
  grep -oE '(ssh-(ed25519|rsa|dss)|ecdsa-sha2-[a-z0-9-]+|sk-[a-z0-9@.-]+) AAAA.*$' /root/.ssh/authorized_keys \
    > "${heim}/.ssh/authorized_keys" || true
  chown "$name:$gruppe" "${heim}/.ssh/authorized_keys"
  chmod 0600 "${heim}/.ssh/authorized_keys"
  sagen "SSH-Schluessel von root fuer ${name} uebernommen"
fi

ziel="$WURZEL"
case "$WURZEL/" in
  "$heim"/*) ;;
  *)
    ziel="${heim}/$(basename "$WURZEL")"
    if [ -e "$ziel" ]; then
      sagen "${ziel} gibt es schon. Dort weitermachen oder den Ordner wegraeumen."
      exit 1
    fi
    cp -a "$WURZEL" "$ziel"
    sagen "Arasul liegt jetzt in ${ziel}; ${WURZEL} wird nicht mehr gebraucht"
    ;;
esac
chown -R "$name:$gruppe" "$ziel"
echo "$name $heim $ziel"
