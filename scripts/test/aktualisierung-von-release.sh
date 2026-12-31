#!/bin/bash
# =============================================================================
# Von der veroeffentlichten Fassung auf diese (J66, 31.12.2026)
# =============================================================================
# `aktualisierung-abnahme.sh` baut beide Pakete aus demselben Commit und stellt
# die `.env` von frueher nach. Hier ist die alte Seite echt: das Paket, das bei
# den Kunden steht, aus dem Release geladen und an seiner Pruefsumme gemessen.
# Seine eigene `install.sh` legt das Geraet an, sein eigenes
# `fassung-einspielen.sh` spielt die neue Fassung ein, wie es das Dashboard tut.
#
# Die Frage: behaelt das Geraet dabei seine KI-Dienste und alles andere, was es
# vorher startete? Und startet es auch nach dem Rueckweg wieder dasselbe?
#
# Zwei Geraete: eines, wie die alte Fassung es hinterlaesst, und eines mit
# eingeschaltetem Firmenordner (vorhandene Profile duerfen nicht fallen).
#
# NICHT gemessen: der Bau der Images und der Start der Container. `install.sh`
# haelt mit `--nur-vorbereiten` davor an; was Compose starten wuerde, sagt
# `docker compose config --services`.
#
# Aufruf (Linux mit Docker):  bash scripts/test/aktualisierung-von-release.sh
# Rueckgabe: 0 wenn jede Probe steht, 1 sonst.
# =============================================================================
set -uo pipefail

# Fassung und Pruefsumme gehoeren zusammen: beide aus dem Release abschreiben.
VON='0.9.0'
VON_SHA256='d57451c0513b5b0e54f0d77d7e5ca46ab8afcb108a402f7e648b9eb92cfafa61'
NACH='99.0.0'
ADRESSE="https://github.com/koljaschoepe/arasul-jet/releases/download/v${VON}/arasul-${VON}.tar.gz"

WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FEHLER=0

probe() {
  local was="$1"; shift
  if "$@" >/dev/null 2>&1; then
    echo "   ok    $was"
  else
    echo "   FEHLT $was"
    FEHLER=1
  fi
}
wert() { sed -n "s/^${2}=//p" "$1" 2>/dev/null | sed -n '$p'; }
dienste() { (cd "$1" && docker compose config --services 2>/dev/null | LC_ALL=C sort); }
volumes() { (cd "$1" && docker compose config --volumes 2>/dev/null | LC_ALL=C sort); }
hat_ki() { grep -qx llm-service "$1" && grep -qx embedding-service "$1"; }
ohne_profil() { ! grep -q lokale-ki "$1"; }
# Jede Zeile der ersten Datei steht auch in der zweiten, und die erste ist nicht leer.
enthalten() { [ -s "$1" ] && [ -z "$(LC_ALL=C comm -23 "$1" "$2")" ]; }
abbruch() {
  echo "   FEHLT $1"
  sed 's/^/     /' "$2"
  exit 1
}

TMP="$(mktemp -d -t arasul-von-release.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT
export FASSUNG_NUR_VORBEREITEN=1 FASSUNG_OHNE_GESUNDHEIT=1

echo ""
echo "-> Aktualisierung vom echten Release ${VON} auf diesen Stand"
curl -fsSL --retry 5 --retry-all-errors --max-time 300 -o "${TMP}/alt.tar.gz" "$ADRESSE" 2>"${TMP}/laden.log" \
  || abbruch "Release ${VON} laesst sich laden" "${TMP}/laden.log"
sha256sum "${TMP}/alt.tar.gz" >"${TMP}/summe"
[ "$(cut -d' ' -f1 "${TMP}/summe")" = "$VON_SHA256" ] \
  || abbruch "Pruefsumme des Release ${VON} stimmt" "${TMP}/summe"
bash "${WURZEL}/scripts/deploy/artefakt-bauen.sh" --ausgabe "${TMP}/dist" --fassung "$NACH" \
  >"${TMP}/bau.log" 2>&1 || abbruch "das neue Artefakt laesst sich bauen" "${TMP}/bau.log"

geraet() { # <name> <zusaetzliches profil oder leer>
  local name="$1" profil="$2"
  local ort="${TMP}/${name}" alt neu status
  alt="${ort}/arasul-${VON}"
  neu="${ort}/arasul-${NACH}"
  export ARASUL_ZEIGER="${ort}/zeiger" ARASUL_PROJEKT="arasul-release-${name}-$$"
  echo "   ${name}:"

  mkdir -p "$ort"
  tar xzf "${TMP}/alt.tar.gz" -C "$ort"
  (cd "$alt" && ./install.sh --nur-vorbereiten --passwort 'AbnahmeCi2026x') >"${ort}/install.log" 2>&1 \
    || abbruch "install.sh der Fassung ${VON} laeuft durch" "${ort}/install.log"
  if [ -n "$profil" ]; then
    sed -i '/^COMPOSE_PROFILES=/d' "${alt}/.env"
    printf '\nCOMPOSE_PROFILES=%s\n' "$profil" >>"${alt}/.env"
  fi
  dienste "$alt" >"${ort}/dienste-vorher"
  volumes "$alt" >"${ort}/volumes-vorher"
  cp "${alt}/.env" "${ort}/env-vorher"
  probe "  ${VON} startet beide KI-Dienste" hat_ki "${ort}/dienste-vorher"
  probe "  ${VON} kennt das Profil lokale-ki nicht" ohne_profil "${alt}/.env"

  mkdir -p "${alt}/data/updates/fassungen"
  cp "${TMP}/dist/arasul-${NACH}.tar.gz" "${TMP}/dist/arasul-${NACH}.tar.gz.sha256" "${alt}/data/updates/fassungen/"
  bash "${alt}/scripts/deploy/fassung-einspielen.sh" einspielen \
    "${alt}/data/updates/fassungen/arasul-${NACH}.tar.gz" "$NACH" hin >"${ort}/hin.log" 2>&1
  status="${neu}/data/updates/fassung"
  if [ ! -f "${neu}/.env" ]; then
    cat "${alt}/data/updates/fassung/lauf.log" >>"${ort}/hin.log" 2>/dev/null
    abbruch "der neue Ordner hat das Geraet uebernommen" "${ort}/hin.log"
  fi
  dienste "$neu" >"${ort}/dienste-nachher"
  volumes "$neu" >"${ort}/volumes-nachher"
  probe "  eingespielt, Status fertig" grep -q '"status": "fertig"' "${status}/status.json"
  probe "  SYSTEM_VERSION ist die neue" test "$(wert "${neu}/.env" SYSTEM_VERSION)" = "$NACH"
  probe "  beide KI-Dienste starten weiter" hat_ki "${ort}/dienste-nachher"
  probe "  jeder andere Dienst von vorher auch" enthalten "${ort}/dienste-vorher" "${ort}/dienste-nachher"
  probe "  jedes Volume von vorher auch (Modelle, Datenbank)" enthalten "${ort}/volumes-vorher" "${ort}/volumes-nachher"
  probe "  die Wahl steht in der .env" test "$(wert "${neu}/.env" ARASUL_LOKALE_KI)" = ja
  probe "  Profile: ${profil:+$profil,}lokale-ki" \
    test "$(wert "${neu}/.env" COMPOSE_PROFILES)" = "${profil:+$profil,}lokale-ki"
  probe "  das Modell ist dasselbe" \
    test "$(wert "${neu}/.env" LLM_MODEL)" = "$(wert "${ort}/env-vorher" LLM_MODEL)"
  probe "  das Datenbankpasswort ist dasselbe" \
    test "$(wert "${neu}/.env" POSTGRES_PASSWORD)" = "$(wert "${ort}/env-vorher" POSTGRES_PASSWORD)"

  bash "${neu}/scripts/deploy/fassung-einspielen.sh" zurueck her >"${ort}/her.log" 2>&1
  dienste "$alt" >"${ort}/dienste-zurueck"
  probe "  zurueck auf ${VON}: die Fassung stimmt" test "$(wert "${alt}/.env" SYSTEM_VERSION)" = "$VON"
  probe "  zurueck auf ${VON}: dieselben Dienste wie am Anfang" \
    cmp -s "${ort}/dienste-vorher" "${ort}/dienste-zurueck"
}

# Nebeneinander: jedes Geraet hat eigenen Ordner, Zeiger und Projektnamen. Die
# Zahl der Proben kommt aus der Ausgabe, denn Zaehler einer Subshell kommen
# nicht zurueck.
(geraet frisch ''; exit "$FEHLER") >"${TMP}/frisch.out" 2>&1 &
ERSTES=$!
(geraet firmenordner firmenordner; exit "$FEHLER") >"${TMP}/firmenordner.out" 2>&1 &
ZWEITES=$!
wait "$ERSTES" || FEHLER=1
wait "$ZWEITES" || FEHLER=1
cat "${TMP}/frisch.out" "${TMP}/firmenordner.out"
PROBEN="$(cat "${TMP}/frisch.out" "${TMP}/firmenordner.out" | grep -c '^   ok ')"
[ "$PROBEN" -eq 26 ] || { echo "   FEHLT erwartet sind 26 gruene Proben, es sind ${PROBEN}"; FEHLER=1; }

echo ""
if [ "$FEHLER" = 0 ]; then
  echo "   Von ${VON}: ${PROBEN} von ${PROBEN} Proben stehen"
else
  echo "   Von ${VON}: FEHLGESCHLAGEN"
  for datei in "$TMP"/*/dienste-* "$TMP"/*/hin.log "$TMP"/*/her.log "$TMP"/*/arasul-*/data/updates/fassung/lauf.log; do
    [ -s "$datei" ] || continue
    echo "--- ${datei#"$TMP"/}"
    tail -40 "$datei"
  done
fi
exit "$FEHLER"
