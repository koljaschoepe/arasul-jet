#!/bin/bash
# =============================================================================
# Die eigenen Images fuer das Release bauen (J70, 01.01.2027)
# =============================================================================
#   scripts/deploy/images-bauen.sh --fassung 1.2.0 --ausgabe dist/images
#   -> dist/images/arasul-image-<dienst>-1.2.0-amd64.tgz   je Dienst eine Datei
#      dist/images/arasul-images.txt                       die Liste dazu
#
# `artefakt-bauen.sh --images dist/images/arasul-images.txt` legt die Liste ins
# Artefakt; die Dateien gehoeren ans Release. Was das Geraet damit tut, steht in
# `scripts/lib/fertige-images.sh`.
#
# GEBAUT WIRD MIT DEM COMPOSE DES PRODUKTS, also mit denselben Dockerfiles und
# Argumenten wie am Geraet. Dazu kommen nur der Name und drei Etiketten; mit der
# Fassung als Etikett hat jedes Release eigene Digests.
#
# DIE DATEIEN HEISSEN .tgz UND NIE .tar.gz: die Website und das Ara-Kit nehmen am
# Release die erste Datei auf `.tar.gz`, und das muss das Artefakt bleiben.
#
# Nur fuer die Architektur dieses Rechners. KI-Dienste sind nicht dabei.
# =============================================================================
set -euo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$WURZEL"
# shellcheck source=../lib/fassung.sh
source scripts/lib/fassung.sh
# shellcheck source=../lib/fertige-images.sh
source scripts/lib/fertige-images.sh

AUSGABE=dist/images
FASSUNG=''
while [ $# -gt 0 ]; do
  case "$1" in
    --ausgabe) AUSGABE="$2"; shift 2 ;;
    --fassung) FASSUNG="$2"; shift 2 ;;
    *) echo "Aufruf: $0 [--fassung <Nummer>] [--ausgabe <Ordner>]" >&2; exit 2 ;;
  esac
done
FASSUNG="${FASSUNG:-$(fassung_aus_bau "$WURZEL")}"
[ -n "$FASSUNG" ] || { echo "Keine Fassung ermittelbar." >&2; exit 1; }
ART="$(images_architektur)"
STAND="$(git rev-parse HEAD)"

mkdir -p "$AUSGABE"
AUSGABE="$(cd "$AUSGABE" && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

{
  echo 'services:'
  for dienst in $EIGENE_DIENSTE; do
    cat <<YAML
  ${dienst}:
    image: arasul-platform-${dienst}:${FASSUNG}
    build:
      labels:
        org.opencontainers.image.version: '${FASSUNG}'
        org.opencontainers.image.revision: '${STAND}'
        org.opencontainers.image.architecture: '${ART}'
YAML
  done
} > "${TMP}/namen.yaml"

echo "Images ${FASSUNG} fuer ${ART}"
# Ohne Herkunftsnachweis: er machte aus jedem Image ein Verzeichnis zweier
# Manifeste, und im zweiten stuende nur, was das Artefakt schon sagt.
export BUILDX_NO_DEFAULT_ATTESTATIONS=1
# shellcheck disable=SC2086
docker compose -f docker-compose.yml -f "${TMP}/namen.yaml" build --parallel $EIGENE_DIENSTE

# Ein Image als Datei; die Zeile fuer die Liste landet in ${TMP}/<dienst>.zeile.
packen() { # <dienst>
  local dienst="$1" name datei gebaut digests bytes tar
  name="arasul-platform-${dienst}:${FASSUNG}"
  datei="arasul-image-${dienst}-${FASSUNG}-${ART}.tgz"
  tar="${TMP}/${dienst}.tar"
  gebaut="$(docker image inspect --format '{{.Architecture}}' "$name")"
  if [ "$gebaut" != "$ART" ]; then
    echo "${name} ist fuer ${gebaut} gebaut, nicht fuer ${ART}." >&2
    return 1
  fi
  docker save -o "$tar" "$name" || return 1
  digests="$(python3 "${TMP}/digests.py" "$tar")" || return 1
  gzip -nc "$tar" > "${AUSGABE}/${datei}" || return 1
  rm -f "$tar"
  bytes="$(wc -c < "${AUSGABE}/${datei}" | tr -d ' ')"
  echo "image ${ART} ${dienst} ${bytes} $(_image_summe "${AUSGABE}/${datei}") ${digests} ${datei}" > "${TMP}/${dienst}.zeile"
  echo "  ${datei}  $((bytes / 1000000)) MB"
}

# Beide Digests stehen im Archiv selbst; welchen Docker spaeter als Id nennt,
# haengt von seiner Speicherart ab.
cat > "${TMP}/digests.py" <<'PY'
import json, re, sys, tarfile

with tarfile.open(sys.argv[1]) as archiv:
    def lies(name):
        return json.load(archiv.extractfile(name))
    bilder, verzeichnis = lies("manifest.json"), lies("index.json")["manifests"]
if len(bilder) != 1 or len(verzeichnis) != 1:
    raise SystemExit(f"{len(bilder)} Images und {len(verzeichnis)} Manifeste im Archiv, erwartet je eines")
config = "sha256:" + bilder[0]["Config"].split("/")[-1].removesuffix(".json")
manifest = verzeichnis[0]["digest"]
for digest in (config, manifest):
    if not re.fullmatch(r"sha256:[0-9a-f]{64}", digest):
        raise SystemExit(f"Kein Digest: {digest}")
print(config, manifest)
PY

laeufe=()
for dienst in $EIGENE_DIENSTE; do
  packen "$dienst" &
  laeufe+=("$!")
done
for lauf in "${laeufe[@]}"; do
  wait "$lauf" || { echo "Ein Image liess sich nicht packen, siehe oben." >&2; exit 1; }
done

LISTE="${AUSGABE}/${FERTIGE_IMAGES_LISTE}"
{
  echo '# Fertige Images dieser Fassung (docs/ops/AUSLIEFERUNG.md, "Fertige Images").'
  echo '# image <architektur> <dienst> <bytes> <sha256 der datei> <config-digest> <manifest-digest> <datei>'
  echo "fassung ${FASSUNG}"
  for dienst in $EIGENE_DIENSTE; do cat "${TMP}/${dienst}.zeile"; done
} > "$LISTE"
echo "  ${LISTE}"
