#!/bin/bash
# =============================================================================
# Bricht die Installation ab, steht der Grund da (J89, 02.01.2027)
# =============================================================================
# Bis 0.24.0 endete die Einrichtung ohne Rueckfragen bei einem Passwort ohne
# Ziffer wortlos, und die Vorkonfiguration zog selbst solche Passwoerter.
#
#   1. Ein Passwort, das nicht passt: Grund, Schritt, Rueckgabe ungleich 0, und
#      das Passwort steht nirgends
#   2. Die Fragen: ein zu einfaches Passwort wird abgelehnt und neu gefragt, in
#      der .env steht nur die Antwort, ohne Tastatur endet es mit Grund
#   3. Erzeugte Startpasswoerter: viele Ziehungen, geprueft ohne die eigene Regel
#   4. install.sh: dieselben Gruende, bevor etwas geaendert ist; Schalter ohne Wert
#   5. Ein unerwarteter Abbruch nennt Schritt und Stelle, in allen vier Skripten
#
# Zu jedem Punkt die Gegenprobe am Stand davor. Ohne Geraet, ohne Netz, ohne root;
# laeuft in der CI und am Mac. Die Suche nach derselben Form im ganzen Repo macht
# scripts/test/stiller-tod.py. Rueckgabe 0, wenn alles gruen ist.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
rot=0
pruefe() { # <Beschriftung> <ja|nein> [Hinweis]
  if [ "$2" = ja ]; then printf 'gruen  %s\n' "$1"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
hat() { grep -qE -- "$1" <<<"$2"; }
hat_nicht() { ! hat "$@"; }

# Ein Wegwerfbaum je Fall; `sudo`, `docker` und `ip` sind Attrappen, am Rechner aendert
# sich nichts.
mkdir -p "$TMP/bin" "$TMP/heim"
printf '#!/bin/bash\nexit 0\n' >"$TMP/bin/sudo"
printf '#!/bin/bash\ncase "$*" in *version*) echo 29.0.0 ;; esac\nexit 0\n' >"$TMP/bin/docker"
printf '#!/bin/bash\nexit 0\n' >"$TMP/bin/ip"   # fehlt am Mac
chmod +x "$TMP/bin/sudo" "$TMP/bin/docker" "$TMP/bin/ip"
baum() { # <name>
  local b="$TMP/$1"
  mkdir -p "$b/config"
  cp -R "$WURZEL/install.sh" "$WURZEL/arasul" "$WURZEL/scripts" "$b/"
  cp -R "$WURZEL/config/logrotate.d" "$WURZEL/config/platforms" "$b/config/" 2>/dev/null
  echo '{"fassung": "9.9.9", "commit": "abc1234"}' >"$b/arasul-release.json"
  printf '%s\n' "$b"
}
# Ersetzt in einer Datei genau eine Stelle; ohne Treffer ist die Gegenprobe wertlos.
tausche() { # <datei> <alt> <neu>
  python3 - "$@" <<'PY' || { pruefe "Gegenprobe greift in ${1##*/}" nein "$2"; return 1; }
import sys
datei, alt, neu = sys.argv[1:]
text = open(datei, encoding='utf-8').read()
if text.count(alt) != 1:
    sys.exit(1)
open(datei, 'w', encoding='utf-8').write(text.replace(alt, neu))
PY
}
# perl statt `timeout`, das es am Mac nicht gibt: eine Frage ohne Antwort haengt sonst.
starte() { # <baum> <befehl>...
  local b="$1"; shift
  (cd "$b" && env -u ADMIN_PASSWORD HOME="$TMP/heim" PATH="$TMP/bin:$PATH" ARASUL_ZEIGER="$TMP/heim/zeiger" \
    ARASUL_ZUGANG=privat ARASUL_LOKALE_KI=nein perl -e 'alarm 90; exec @ARGV or exit 127' "$@") 2>&1 |
    sed $'s/\x1b\\[[0-9;]*m//g'
  return "${PIPESTATUS[0]}"
}

echo "== 1. Einrichtung ohne Rueckfragen =="
B="$(baum setup)"
einrichten() { starte "$1" env "ADMIN_PASSWORD=$2" bash scripts/interactive_setup.sh --non-interactive </dev/null; }
while IFS='|' read -r pw grund; do
  aus="$(einrichten "$B" "$pw")"; rc=$?
  pruefe "$grund" "$([ "$rc" = 1 ] && hat "ADMIN_PASSWORD ungueltig: .*$grund" "$aus" && echo ja || echo nein)" "$rc: $(tail -n 3 <<<"$aus")"
  pruefe "  der Schritt steht da, das Passwort nicht, keine .env" \
    "$(hat 'Abgebrochen im Schritt "2/6 Administrator-Konto"' "$aus" && ! grep -qF -- "$pw" <<<"$aus" && [ ! -e "$B/.env" ] && echo ja || echo nein)" "$aus"
done <<'FAELLE'
NurBuchstabenImWort|Ziffer
nurkleine2026|Grossbuchstabe
NURGROSSE2026|Kleinbuchstabe
Kurz1|Mindestens 8 Zeichen
FAELLE
aus="$(starte "$B" bash scripts/interactive_setup.sh --non-interactive </dev/null)"; rc=$?
pruefe "ganz ohne Passwort: auch das steht da" "$([ "$rc" = 1 ] && hat 'ADMIN_PASSWORD muss gesetzt sein' "$aus" && echo ja || echo nein)" "$aus"
aus="$(einrichten "$B" Geheim2026x)"; rc=$?
pruefe "ein gutes Passwort laeuft durch, ohne ein Wort von Abbruch" \
  "$([ "$rc" = 0 ] && grep -qx 'ADMIN_PASSWORD=Geheim2026x' "$B/.env" && hat_nicht Abgebrochen "$aus" && echo ja || echo nein)" "$rc: $(tail -n 5 <<<"$aus")"

NEU='if ! pw_error="$(passwort_pruefen "$ADMIN_PASSWORD" 8)"; then'
ALT='pw_error=$(passwort_pruefen "$ADMIN_PASSWORD" 8)
        if [ $? -ne 0 ]; then'
G="$(baum setup-alt)"
tausche "$G/scripts/interactive_setup.sh" "$NEU" "$ALT"
aus="$(einrichten "$G" NurBuchstabenImWort)"; rc=$?
pruefe "Gegenprobe: die alte Form nennt den Grund nicht, aber jetzt Schritt und Zeile" \
  "$([ "$rc" = 1 ] && hat_nicht Ziffer "$aus" && hat '2/6 Administrator-Konto" \(interactive_setup.sh, Zeile [0-9]+, Rueckgabe 1\)' "$aus" && echo ja || echo nein)" "$aus"
tausche "$G/scripts/interactive_setup.sh" $'abbruch_melden_an\n' ''
aus="$(einrichten "$G" NurBuchstabenImWort)"; rc=$?
pruefe "Gegenprobe: ohne die Falle endet sie stumm, wie bis 0.24.0" \
  "$([ "$rc" = 1 ] && hat_nicht 'Ziffer|Abgebrochen' "$aus" && echo ja || echo nein)" "$aus"

echo "== 2. Einrichtung mit Fragen =="
F="$(baum fragen)"
aus="$(printf '%s\n' '' NurBuchstabenImWort Geheim2026x Geheim2026x '' '' n n j | starte "$F" bash scripts/interactive_setup.sh)"; rc=$?
pruefe "ein Passwort ohne Ziffer wird abgelehnt und neu gefragt" \
  "$([ "$rc" = 0 ] && hat 'Ziffer' "$aus" && grep -qx 'ADMIN_PASSWORD=Geheim2026x' "$F/.env" && echo ja || echo nein)" "$rc: $(tail -n 5 <<<"$aus")"
pruefe "  die Fragen sind zu sehen" "$(ja hat 'Benutzername.*\[admin\]' "$aus")"
pruefe "  in der .env steht nur die Antwort, nicht die Frage" \
  "$([ "$(grep -cxE 'ADMIN_USERNAME=admin|ADMIN_EMAIL=admin@arasul.local|MDNS_NAME=arasul' "$F/.env")" = 3 ] && echo ja || echo nein)"
rm -f "$F/.env"
aus="$(starte "$F" bash scripts/interactive_setup.sh </dev/null)"; rc=$?
pruefe "ohne Tastatur endet es mit einem Grund, statt ewig zu fragen" \
  "$([ "$rc" = 1 ] && hat 'Keine Eingabe moeglich' "$aus" && echo ja || echo nein)" "$rc: $(tail -n 3 <<<"$aus")"

echo "== 3. Erzeugte Startpasswoerter =="
# Geprueft mit grep und nicht mit `passwort_pruefen`: der Erzeuger soll sich nicht
# selbst bestaetigen.
passend() { # <datei> <laenge>
  LC_ALL=C grep -xE "[A-Za-z0-9]{$2}" "$1" | LC_ALL=C grep '[A-Z]' | LC_ALL=C grep '[a-z]' | LC_ALL=C grep -c '[0-9]'
}
source "$WURZEL/scripts/lib/startpasswort.sh"
LAENGEN='8:400 16:1500 19:400 20:400 32:200'
ziehungen=()
for paar in $LAENGEN; do   # nebeneinander, sonst dauert es eine halbe Minute
  for ((i = 0; i < ${paar#*:}; i++)); do startpasswort_erzeugen "${paar%:*}"; echo; done >"$TMP/neu-${paar%:*}" &
  ziehungen+=("$!")
done
for ((i = 0; i < 1500; i++)); do
  roh="$(openssl rand -base64 16 | tr -dc 'a-zA-Z0-9!@#$%')"; printf '%s\n' "${roh:0:16}"
done >"$TMP/alt-16" &
ziehungen+=("$!")
wait "${ziehungen[@]}"
for paar in $LAENGEN; do
  laenge="${paar%:*}"; zahl="${paar#*:}"
  gut="$(passend "$TMP/neu-$laenge" "$laenge")"
  pruefe "${zahl} Ziehungen zu ${laenge} Zeichen: alle passen, keine doppelt" \
    "$([ "$gut" = "$zahl" ] && [ "$(sort -u "$TMP/neu-$laenge" | wc -l | tr -d ' ')" = "$zahl" ] && echo ja || echo nein)" "$gut passen"
done
gut="$(passend "$TMP/alt-16" 16)"
pruefe "Gegenprobe: vom alten Erzeuger passen nicht alle" "$(ja [ "$gut" -lt 1500 ])" "$gut von 1500"
printf '#!/bin/bash\nexit 1\n' >"$TMP/kein-zufall"; chmod +x "$TMP/kein-zufall"
mkdir -p "$TMP/ohne-openssl" "$TMP/ohne-alles"
cp "$TMP/kein-zufall" "$TMP/ohne-openssl/openssl"
cp "$TMP/kein-zufall" "$TMP/ohne-alles/openssl"; cp "$TMP/kein-zufall" "$TMP/ohne-alles/head"
for ((i = 0; i < 50; i++)); do PATH="$TMP/ohne-openssl:$PATH" startpasswort_erzeugen 16; echo; done >"$TMP/ohne"
pruefe "ohne openssl genauso" "$(ja [ "$(passend "$TMP/ohne" 16)" = 50 ])"
aus="$(PATH="$TMP/ohne-alles:$PATH" startpasswort_erzeugen 16 2>&1)"; rc=$?
pruefe "ohne Zufall kein Passwort, sondern der Grund" "$([ "$rc" = 1 ] && hat 'kein Startpasswort erzeugen' "$aus" && echo ja || echo nein)" "$aus"
pruefe "kein Skript zieht sein Startpasswort an dem Erzeuger vorbei" \
  "$([ "$(grep -hE '^[^#]*\b(ADMIN_PASSWORD|PASSWORT)="?\$\(' "$WURZEL/install.sh" "$WURZEL/arasul" "$WURZEL/scripts/setup/preconfigure.sh" | grep -vcE 'startpasswort_erzeugen|grep "\^ADMIN_PASSWORD=')" = 0 ] &&
    [ "$(cat "$WURZEL/install.sh" "$WURZEL/scripts/setup/preconfigure.sh" | grep -c '\$(startpasswort_erzeugen ')" = 3 ] && echo ja || echo nein)"

echo "== 4. install.sh =="
I="$(baum install)"
aus="$(starte "$I" bash install.sh --ohne-lokale-ki --passwort NurBuchstabenImWort </dev/null)"; rc=$?
pruefe "der Grund steht da, bevor etwas geaendert ist" \
  "$([ "$rc" = 1 ] && hat 'Startpasswort passt nicht: .*Ziffer' "$aus" && hat 'Geaendert wurde nichts' "$aus" && [ ! -e "$I/.env" ] && [ ! -e "$I/config/device" ] && echo ja || echo nein)" "$aus"
pruefe "  ohne das Passwort" "$(ja hat_nicht NurBuchstabenImWort "$aus")"
aus="$(starte "$I" bash install.sh --nur-vorbereiten --ohne-lokale-ki --passwort NurBuchstabenImWort </dev/null)"; rc=$?
pruefe "auch aus dem Assistenten heraus: Grund und Schritt, der Schritt nur einmal" \
  "$([ "$rc" = 1 ] && hat 'ungueltig: .*Ziffer' "$aus" && [ "$(grep -c 'Abgebrochen im Schritt' <<<"$aus")" = 1 ] && echo ja || echo nein)" "$aus"
for schalter in --passwort --name --uebernehmen --zugang --private-adresse --wiederherstellungscode; do
  aus="$(starte "$I" bash install.sh "$schalter" </dev/null)"; rc=$?
  pruefe "${schalter} ohne Wert" "$([ "$rc" = 2 ] && hat "$schalter braucht einen Wert" "$aus" && echo ja || echo nein)" "$rc: $aus"
done
aus="$(starte "$I" bash install.sh --nur-vorbereiten --ohne-lokale-ki </dev/null)"; rc=$?
pruefe "ohne Angabe ein eigenes Passwort, und es laeuft durch" \
  "$([ "$rc" = 0 ] && hat_nicht Abgebrochen "$aus" && echo ja || echo nein)" "$rc: $(tail -n 5 <<<"$aus")"
sed -n 's/^ADMIN_PASSWORD=//p' "$I/.env" >"$TMP/aus-install"
pruefe "  es passt" "$(ja [ "$(passend "$TMP/aus-install" 19)" = 1 ])"

echo "== 5. Ein unerwarteter Abbruch =="
# `false` mitten in einem Schritt: ein Befehl, der scheitert und nichts sagt.
U="$(baum unerwartet)"
tausche "$U/install.sh" 'schritt "Netzname setzen"' $'schritt "Netzname setzen"\nfalse'
aus="$(starte "$U" bash install.sh --nur-vorbereiten --ohne-lokale-ki </dev/null)"; rc=$?
pruefe "install.sh" "$([ "$rc" = 1 ] && hat 'Abgebrochen im Schritt "Netzname setzen" \(install.sh, Zeile [0-9]+, Rueckgabe 1\)' "$aus" && echo ja || echo nein)" "$(tail -n 3 <<<"$aus")"
zeile="$(grep -nx false "$U/install.sh" | cut -d: -f1)"
pruefe "  mit der richtigen Zeile" "$(ja hat "Zeile ${zeile}," "$aus")" "erwartet $zeile"
tausche "$U/scripts/interactive_setup.sh" $'detect_hardware() {\n' $'detect_hardware() {\n    false\n'
rm -f "$U/.env"
aus="$(einrichten "$U" Geheim2026x)"; rc=$?
pruefe "interactive_setup.sh, in einer Funktion" "$([ "$rc" = 1 ] && hat '"1/6 Hardware-Erkennung" \(interactive_setup.sh, Zeile' "$aus" && echo ja || echo nein)" "$(tail -n 3 <<<"$aus")"
tausche "$U/arasul" 'schritt "Lokale KI waehlen"' $'schritt "Lokale KI waehlen"\n    false'
aus="$(starte "$U" bash arasul bootstrap --skip-pull </dev/null)"; rc=$?
pruefe "arasul bootstrap, mit dem Ort des Protokolls" \
  "$([ "$rc" = 1 ] && hat '"Lokale KI waehlen" \(arasul, Zeile' "$aus" && hat '^Protokoll: .*/logs/bootstrap_' "$aus" && echo ja || echo nein)" "$(tail -n 4 <<<"$aus")"
tausche "$U/scripts/setup/preconfigure.sh" $'log_step 1 "Hardware erkennen"\n' $'log_step 1 "Hardware erkennen"\nfalse\n'
aus="$(starte "$U" bash scripts/setup/preconfigure.sh </dev/null)"; rc=$?
pruefe "preconfigure.sh" "$([ "$rc" = 1 ] && hat '"1/16 Hardware erkennen" \(preconfigure.sh, Zeile' "$aus" && echo ja || echo nein)" "$(tail -n 3 <<<"$aus")"
cat >"$TMP/harmlos.sh" <<'SKRIPT'
source "$1/scripts/lib/abbruch.sh"; abbruch_melden_an
sucht() { grep nichts /dev/null; echo weiter; }
wert="$(sucht)"; if ! grep nichts /dev/null; then :; fi; grep nichts /dev/null || true
echo "$wert"
SKRIPT
aus="$(bash -euo pipefail "$TMP/harmlos.sh" "$WURZEL" 2>&1)"; rc=$?
pruefe "Gegenprobe: ein aufgefangener Fehler meldet keinen Abbruch" "$([ "$rc" = 0 ] && [ "$aus" = weiter ] && echo ja || echo nein)" "$aus"

echo
if [ "$rot" -eq 0 ]; then echo "Abbruch der Installation: GRUEN"; exit 0; fi
echo "Abbruch der Installation: ROT, ${rot} Pruefung(en)."
exit 1
