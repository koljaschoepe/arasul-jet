#!/bin/bash
# =============================================================================
# Fertige Images: wann geladen und wann gebaut wird (J70, 01.01.2027)
# =============================================================================
# `scripts/lib/fertige-images.sh` gegen ein Docker aus Papier und einen Ordner
# als Quelle. Die Frage ist jedes Mal dieselbe: was bleibt zum Bauen uebrig? Ein
# Image, das hier faelschlich als geladen gilt, fehlt dem Geraet beim Start; eines
# mit falschem Inhalt darf nie unter dem Namen landen, den Compose startet.
# Den echten Weg misst `fertige-images-abnahme.sh` (CI, Job "Fertige Images").
#
# Rueckgabe 0, wenn jede Probe steht.
# =============================================================================
# MIT `-e`, wie im Bootstrap: dort beendete ein nicht geladenes Image im ersten
# Lauf der CI die ganze Aktualisierung, statt dass das Geraet es baute.
set -euo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=scripts/lib/fertige-images.sh
source "${WURZEL}/scripts/lib/fertige-images.sh"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
rot=0
gleich() { # <was> <erwartet> <bekommen>
  if [ "$2" = "$3" ]; then echo "   ok    $1"
  else echo "   FEHLT $1: erwartet \"$2\", bekommen \"$3\""; rot=1; fi
}
log_info() { echo "$*" >> "$T/log"; }
log_success() { log_info "$@"; }
log_warning() { log_info "$@"; }
uname() { echo "$RECHNER"; }

# Docker aus Papier: `images` haelt Name und Id. Eine "Image-Datei" ist eine Zeile
# `<name> <id>`; `load` traegt sie ein, wie es das echte tut.
docker() {
  echo "$*" >> "$T/docker"
  case "$1 ${2:-}" in
    "image inspect")
      # Nach dem Etikett gefragt, nach der Id, oder nur, ob es das Image gibt.
      case "$*" in
        *image.version*) echo "$ETIKETT" ;;
        *) awk -v n="${!#}" '$1 == n { i = $2 } END { if (i) print i; exit !i }' "$T/images" ;;
      esac ;;
    "load -q") cat "$4" >> "$T/images" ;;
    "tag "*) local id; id="$(docker image inspect --format x "$2")" && echo "$3 $id" >> "$T/images" ;;
    "images "*) sed -n "s/^$4:\([^ ]*\) .*/\1/p" "$T/images" ;;
    "rmi "*) grep -v "^$2 " "$T/images" > "$T/neu"; mv "$T/neu" "$T/images" ;;
  esac
}
latest() { docker image inspect --format x "arasul-platform-$1:latest" 2>/dev/null || true; }

neu() { # frisches Geraet mit drei Diensten, zu allen gibt es eine Datei
  rm -rf "$T/geraet" "$T/quelle"; mkdir -p "$T/geraet" "$T/quelle"
  : > "$T/images"; : > "$T/log"; : > "$T/docker"
  RECHNER=x86_64; ETIKETT=''
  unset ARASUL_SELBST_BAUEN ARASUL_IMAGES_QUELLE
  {
    echo "# Kommentar"; echo "fassung 1.0.0"
    local d
    for d in eins zwei drei; do
      echo "arasul-platform-$d:1.0.0 sha256:c-$d" > "$T/quelle/$d.tgz"
      echo "image amd64 $d 2000000 $(_image_summe "$T/quelle/$d.tgz") sha256:c-$d sha256:m-$d $d.tgz"
    done
    echo "quelle $T/quelle"
  } > "$T/geraet/arasul-images.txt"
}
laden() { fertige_images_laden "$T/geraet" eins zwei drei; }

echo "-> Fertige Images: laden oder bauen"
neu; laden
gleich "alle drei geladen" "eins zwei drei" "$IMAGES_GELADEN"
gleich "nichts zu bauen" "" "$IMAGES_ZU_BAUEN"
gleich "gestartet wird das geladene" "sha256:c-zwei" "$(latest zwei)"
gleich "kein Rest auf der Platte" "arasul-images.txt" "$(ls -A "$T/geraet")"

: > "$T/docker"; rm -rf "$T/quelle"; echo "arasul-platform-eins:latest sha256:fremd" >> "$T/images"; laden
gleich "der Weg zurueck laedt nichts und braucht keine Quelle" "0" "$(grep -c '^load' "$T/docker" || true)"
gleich "und startet wieder das Image dieser Fassung" "sha256:c-eins" "$(latest eins)"

neu; sed -i.bak 's/sha256:c-eins/sha256:m-eins/' "$T/quelle/eins.tgz"
sed -i.bak "s/^\(image amd64 eins [0-9]*\) [0-9a-f]*/\1 $(_image_summe "$T/quelle/eins.tgz")/" "$T/geraet/arasul-images.txt"; laden
gleich "der Digest des Manifests zaehlt auch" "eins zwei drei" "$IMAGES_GELADEN"

neu; echo "verdreht" >> "$T/quelle/zwei.tgz"; laden
gleich "falsche Pruefsumme: nur dieses wird gebaut" "zwei" "$IMAGES_ZU_BAUEN"
gleich "und nie geladen" "" "$(latest zwei)"

neu; echo "arasul-platform-drei:1.0.0 sha256:anderes" > "$T/quelle/drei.tgz"
sed -i.bak "s/^\(image amd64 drei [0-9]*\) [0-9a-f]*/\1 $(_image_summe "$T/quelle/drei.tgz")/" "$T/geraet/arasul-images.txt"; laden
gleich "falscher Digest: nur dieses wird gebaut" "drei" "$IMAGES_ZU_BAUEN"
gleich "und startet nicht" "" "$(latest drei)"

neu; rm "$T/quelle/eins.tgz"; laden
gleich "eine Datei fehlt: die anderen werden geladen" "zwei drei" "$IMAGES_GELADEN"
gleich "und die fehlende gebaut" "eins" "$IMAGES_ZU_BAUEN"

neu; rm -r "$T/quelle"; laden
gleich "keine Quelle: alles wird gebaut" "eins zwei drei" "$IMAGES_ZU_BAUEN"
gleich "nach zwei Fehlversuchen ist Schluss" "1" "$(grep -c 'antwortet nicht' "$T/log")"

neu; mv "$T/quelle" "$T/woanders"; ARASUL_IMAGES_QUELLE="$T/woanders" laden
gleich "eine eigene Quelle geht vor" "eins zwei drei" "$IMAGES_GELADEN"
rm -rf "$T/woanders"

neu; RECHNER=aarch64; laden
gleich "ARM baut selbst" "eins zwei drei|" "$IMAGES_ZU_BAUEN|$IMAGES_GELADEN"
neu; mkdir "$T/geraet/.git"; laden
gleich "ein Git-Verzeichnis baut selbst" "eins zwei drei|" "$IMAGES_ZU_BAUEN|$IMAGES_GELADEN"
neu; ARASUL_SELBST_BAUEN=ja laden
gleich "abgewaehlt: baut selbst" "eins zwei drei|" "$IMAGES_ZU_BAUEN|$IMAGES_GELADEN"
laden
gleich "und bleibt dabei, auch ohne den Schalter" "eins zwei drei|" "$IMAGES_ZU_BAUEN|$IMAGES_GELADEN"
ARASUL_SELBST_BAUEN=nein laden
gleich "bis jemand es zuruecknimmt" "|eins zwei drei" "$IMAGES_ZU_BAUEN|$IMAGES_GELADEN"
neu; rm "$T/geraet/arasul-images.txt"; laden
gleich "ein Artefakt ohne Liste baut selbst" "eins zwei drei|" "$IMAGES_ZU_BAUEN|$IMAGES_GELADEN"

backends() { sed -n 's/^arasul-platform-dashboard-backend:\([^ ]*\) .*/\1/p' "$T/images" | xargs; }
vier_fassungen() {
  neu; sed -i.bak 's/^fassung .*/fassung 1.1.0/' "$T/geraet/arasul-images.txt"
  local name
  for name in dashboard-backend:rollback dashboard-backend:0.9.0 dashboard-backend:1.0.0 dashboard-backend:1.0.1 \
    dashboard-backend:1.1.0 dashboard-backend:latest llm-service:0.9.0; do echo "arasul-platform-$name sha256:x" >> "$T/images"; done
  echo "arasul-app-kasse:0.9.0 sha256:x" >> "$T/images"
}
# 1.0.1 ist juenger, aber das Geraet ging danach auf 1.0.0 zurueck.
vier_fassungen; ETIKETT=1.0.0; laden; fertige_images_aufraeumen "$T/geraet"
gleich "aufraeumen: es bleiben diese Fassung und die, die davor lief" "rollback 1.0.0 1.1.0 latest" "$(backends)"
gleich "Apps und lokale KI bleiben" "2" "$(grep -c ':0.9.0 ' "$T/images")"
fertige_images_entfernen 1.1.0
gleich "gescheitertes Update: nur seine Images gehen" "rollback 1.0.0 latest" "$(backends)"
for ETIKETT in '' 1.1.0 0.5.0; do
  wert="$ETIKETT"; vier_fassungen; ETIKETT="$wert"; laden; fertige_images_aufraeumen "$T/geraet"
  gleich "unklar, was davor lief (\"$wert\"): alles bleibt" "rollback 0.9.0 1.0.0 1.0.1 1.1.0 latest" "$(backends)"
done

[ "$rot" -eq 0 ] && echo "   Fertige Images: bestanden" || echo "   Fertige Images: FEHLGESCHLAGEN"
exit "$rot"
