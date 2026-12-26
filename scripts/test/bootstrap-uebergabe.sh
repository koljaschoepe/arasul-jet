#!/bin/bash
# =============================================================================
# `./arasul bootstrap` aus einem frischen Artefakt geht ueber install.sh
# =============================================================================
# Das Skript der Website (`/api/install`) packt das Artefakt aus und ruft
# `./arasul bootstrap`. Ohne den Umweg ueber `install.sh` fehlten die Fassung
# in der `.env`, die Pruefung der UID und die Uebernahme eines vorhandenen
# Geraets, und das interaktive Setup laese aus dem Rohr von `curl | sh`.
# Gemessen wird nur die Weiche: `install.sh` ist hier eine Attrappe.
#
# Aufruf: bash scripts/test/bootstrap-uebergabe.sh    Rueckgabe 0 oder 1
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ORDNER="$(mktemp -d)"
trap 'rm -rf "$ORDNER"' EXIT
cp "$WURZEL/arasul" "$ORDNER/"
mkdir -p "$ORDNER/scripts"
cp -R "$WURZEL/scripts/lib" "$ORDNER/scripts/"
printf '#!/bin/bash\necho ATTRAPPE-INSTALL\n' >"$ORDNER/install.sh"
# Wo die Weiche NICHT greift, soll der Bootstrap sofort an der Hardware enden.
mkdir "$ORDNER/bin"
printf '#!/bin/bash\nexit 1\n' | tee "$ORDNER/bin/docker" "$ORDNER/bin/nvidia-smi" >/dev/null
chmod +x "$ORDNER/bin/"*

rot=0
probe() {
  local was="$1" soll="$2" ausgabe ist=nein
  shift 2
  ausgabe="$(cd "$ORDNER" && PATH="$ORDNER/bin:$PATH" "$@" </dev/null 2>&1)"
  case "$ausgabe" in *ATTRAPPE-INSTALL*) ist=ja ;; esac
  if [ "$ist" = "$soll" ]; then
    echo "gruen  $was"
  else
    echo "ROT    $was (install.sh gerufen: $ist, erwartet: $soll)"
    rot=1
  fi
}

probe 'Quellbaum ohne arasul-release.json: Bootstrap wie bisher' nein bash ./arasul bootstrap
printf '{\n  "fassung": "9.9.9"\n}\n' >"$ORDNER/arasul-release.json"
probe 'Artefakt ohne .env: ueber install.sh' ja bash ./arasul bootstrap
echo 'SYSTEM_VERSION=9.9.8' >"$ORDNER/.env"
probe 'Neues Artefakt ueber alter .env: ueber install.sh' ja bash ./arasul bootstrap
echo 'SYSTEM_VERSION=9.9.9' >"$ORDNER/.env"
probe 'install.sh war schon da: Bootstrap laeuft selbst (keine Schleife)' nein bash ./arasul bootstrap
echo 'SYSTEM_VERSION=9.9.8' >"$ORDNER/.env"
probe 'Von install.sh gerufen (--aktualisierung): keine Schleife' nein \
  bash ./arasul bootstrap --aktualisierung
exit "$rot"
