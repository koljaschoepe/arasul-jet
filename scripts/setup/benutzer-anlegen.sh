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
# Jeder Schritt laesst stehen, was schon da ist: nach einem Abbruch geht derselbe
# Befehl weiter (J72). Liegt dieses Paket schon im Heimatordner, geht es DORT
# weiter; liegt dort eine andere Fassung, kommt dieses daneben, und `install.sh`
# uebernimmt deren Stand.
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
heim="$(getent passwd "$name" | cut -d: -f6)" || { sagen "Das Heimatverzeichnis von ${name} ist nicht zu ermitteln."; exit 1; }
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

# Dasselbe Paket? `arasul-release.json` nennt Fassung und Stand.
dasselbe() { cmp -s "${WURZEL}/arasul-release.json" "$1/arasul-release.json"; }

ziel="$WURZEL"
case "$WURZEL/" in
  "$heim"/*)
    # Eine angefangene Installation traegt Dateien der Container; deren Besitzer
    # bleiben. Nur ein frisch ausgepacktes Paket bekommt den Benutzer.
    [ -f "${WURZEL}/.env" ] || chown -R "$name:$gruppe" "$WURZEL"
    ;;
  *)
    ziel="${heim}/$(basename "$WURZEL")"
    if [ -e "$ziel" ] && ! dasselbe "$ziel" && [ -f "${WURZEL}/arasul-release.json" ]; then
      fassung="$(sed -n 's/.*"fassung"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "${WURZEL}/arasul-release.json")"
      ziel="${heim}/arasul-${fassung}"
    fi
    if [ -e "$ziel" ]; then
      if ! dasselbe "$ziel"; then
        sagen "${ziel} gibt es schon, mit einem anderen Stand. Dort weitermachen oder den Ordner wegraeumen."
        exit 1
      fi
      sagen "Arasul liegt schon in ${ziel}, dort geht es weiter"
    else
      # Erst fertig kopieren, dann umbenennen: ein Abbruch mittendrin laesst
      # keinen halben Ordner zurueck, der wie ein ganzer aussieht.
      rm -rf "${ziel}.unfertig"
      cp -a "$WURZEL" "${ziel}.unfertig"
      chown -R "$name:$gruppe" "${ziel}.unfertig"
      mv "${ziel}.unfertig" "$ziel"
      sagen "Arasul liegt jetzt in ${ziel}; ${WURZEL} wird nicht mehr gebraucht"
    fi
    ;;
esac
echo "$name $heim $ziel"
