#!/bin/bash
# =============================================================================
# Die Pakete eines Abbilds erheben und gegen die Lizenzliste pruefen (J82)
# =============================================================================
#   lizenzen-abbild.sh NAME ABBILD [ORDNER]
#
# NAME ist der Name in config/lizenzen/drittlizenzen.json, ABBILD liegt im
# lokalen Docker. Die Paketliste bleibt als ORDNER/NAME.json liegen; mit ihr
# schreibt `lizenzen.py --erheben NAME ORDNER/NAME.json` die Liste neu.
# syft kommt in fester Fassung mit Pruefsumme, einmal je Rechner.
# =============================================================================
set -euo pipefail

NAME="$1"
ABBILD="$2"
ORDNER="${3:-lizenzen}"
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

SYFT_VERSION=1.58.0
case "$(uname -m)" in
  x86_64) ARCH=amd64; SUMME=8bf6b1b9f1cd0b9eaca595f8f4b45f5d2815850a5b0f78d31fac0023772d24e8 ;;
  aarch64 | arm64) ARCH=arm64; SUMME=3d9c44f7ce58599d3bd81461dfec1db79d0df5590485376831b079896448b1e2 ;;
  *) echo "syft gibt es hier nicht fuer $(uname -m)" >&2; exit 1 ;;
esac

SYFT="${TMPDIR:-/tmp}/syft-$SYFT_VERSION/syft"
if [ ! -x "$SYFT" ]; then
  mkdir -p "$(dirname "$SYFT")"
  archiv="$(dirname "$SYFT")/syft.tar.gz"
  curl -fsSL --retry 3 -o "$archiv" \
    "https://github.com/anchore/syft/releases/download/v${SYFT_VERSION}/syft_${SYFT_VERSION}_linux_${ARCH}.tar.gz"
  echo "$SUMME  $archiv" | sha256sum -c - >/dev/null
  tar xzf "$archiv" -C "$(dirname "$SYFT")" syft
fi

mkdir -p "$ORDNER"
SYFT_CHECK_FOR_APP_UPDATE=false "$SYFT" scan -q "docker:$ABBILD" -o "syft-json=$ORDNER/$NAME.json"
python3 "$WURZEL/scripts/test/lizenzen.py" --wurzel "$WURZEL" --abbild "$NAME" "$ORDNER/$NAME.json"
