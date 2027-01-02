#!/bin/bash
# =============================================================================
# Selbsttest der Waechter (Plan 023, aus der Review von #433)
# =============================================================================
# Ein Waechter, der niemand prueft, meldet irgendwann Ruhe, ohne dass es
# auffaellt. Genau das ist zweimal passiert und beide Male erst spaet gefunden:
# der Suchbereich von bausteine.py war kleiner als sein Anspruch, und
# plan-faden.py zaehlte nur, was es als Plan erkannte.
#
# Dieses Skript baut Beispiele in einem Wegwerfordner und prueft, dass jeder
# Waechter dabei ROT wird. Es prueft NICHT, ob er an echtem Code gruen ist, das
# tun die Waechter selbst im normalen Lauf.
#
# Rueckgabe: 0 wenn jeder Waechter jeden Fall gefunden hat, 1 sonst.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FEHLER=0

TMP="$(mktemp -d -t arasul-waechter.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT

# Erwartet: Beschreibung, erwarteter Rueckgabewert, dann der Befehl.
pruefe() {
  local was="$1" soll="$2"; shift 2
  "$@" >/dev/null 2>&1
  local ist=$?
  if [ "$ist" = "$soll" ]; then
    echo "   ok    $was"
  else
    echo "   FEHLT $was (erwartet $soll, bekommen $ist)"
    FEHLER=1
  fi
}

echo ""
echo "-> Selbsttest der Waechter..."

# --- plan-faden.py ----------------------------------------------------------
mkdir -p "$TMP/faden/docs/plans/active/023-beispiel"
echo "# Plan" > "$TMP/faden/docs/plans/active/023-beispiel/plan.md"
pruefe "Faden: genau ein Plan ist gruen" 0 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"

echo "# Zweiter" > "$TMP/faden/docs/plans/active/024-zweiter.md"
pruefe "Faden: zwei Plaene sind rot" 1 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"
rm "$TMP/faden/docs/plans/active/024-zweiter.md"

mkdir -p "$TMP/faden/docs/plans/active/anhang"
pruefe "Faden: Ordner ohne plan.md ist rot" 1 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"
rmdir "$TMP/faden/docs/plans/active/anhang"

# Die Aufgabenzahl. Am 23.08.2026 standen drei verschiedene Zahlen fuer
# dieselbe Sache im Repo: der Plan sagte 61, CLAUDE.md sagte 64, gezaehlt waren
# es 66. Beide abgeschriebenen Zahlen waren falsch.
cat > "$TMP/faden/docs/plans/active/023-beispiel/plan.md" <<'BEISPIEL'
# Plan mit zwei Aufgaben

## A1 Erste
## A2 Zweite
BEISPIEL
pruefe "Faden: keine genannte Zahl ist gruen" 0 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"

printf '\nDer Plan hat 2 Aufgaben.\n' >> "$TMP/faden/docs/plans/active/023-beispiel/plan.md"
pruefe "Faden: richtige Zahl ist gruen" 0 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"

printf '\nDer Plan hat 7 Aufgaben.\n' >> "$TMP/faden/docs/plans/active/023-beispiel/plan.md"
pruefe "Faden: falsche Zahl im Plan ist rot" 1 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"

echo "Elf Phasen A bis K, 9 Aufgaben." > "$TMP/faden/CLAUDE.md"
pruefe "Faden: falsche Zahl in CLAUDE.md ist rot" 1 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"
rm -f "$TMP/faden/CLAUDE.md"

# Seit dem 26.08.2026 liegt der laufende Plan im Ueberordner. Ein leerer
# Ordner ist deshalb gruen; zwei Plaene bleiben rot (oben geprueft).
rm -r "$TMP/faden/docs/plans/active/023-beispiel"
pruefe "Faden: leerer Ordner ist gruen" 0 python3 "$WURZEL/scripts/test/plan-faden.py" --pfad "$TMP/faden"

# --- wartungsfenster.sh -----------------------------------------------------
# Das Fenster haelt die Selbstheilung zurueck, solange ein Deploy oder ein
# Pruefstand-Build laeuft. Es hat drei Teile, die einzeln stillschweigend
# kaputtgehen koennen: die Datei entsteht, sie wird nachgefasst, und sie
# verschwindet wieder. Der dritte ist der gefaehrlichste — eine liegen
# gebliebene Datei legt die Selbstheilung bis zum Deckel schlafen.
WF="$TMP/wf"
mkdir -p "$WF"
wf_probe() {
  (
    source "$WURZEL/scripts/lib/wartungsfenster.sh"
    WARTUNG_FALLBACK_DIR="$WF"
    WARTUNG_AGENT="gibt-es-nicht-$$"   # erzwingt den Fallback statt Docker
    WARTUNG_TAKT_SEKUNDEN=1
    wartung_herzschlag_an
    [ -f "$WARTUNG_DATEI" ] || exit 1
    # Den INHALT vergleichen, nicht die Groesse: die Datei traegt einen
    # Zeitstempel auf die Sekunde, also muss sie sich nach drei Sekunden
    # geaendert haben. Der erste Wurf dieses Tests prueft nur `-s`, und damit
    # waere er auch dann gruen gewesen, wenn der Herzschlag gar nicht laeuft.
    vorher=$(cat "$WARTUNG_DATEI")
    sleep 3
    nachher=$(cat "$WARTUNG_DATEI" 2>/dev/null)
    [ -n "$nachher" ] || exit 1
    [ "$vorher" != "$nachher" ] || exit 1
    wartung_aus
    # Die Datei BLEIBT liegen, mit `ende=` darin. Der Agent braucht diesen
    # Zeitpunkt, um den Nachlauf zu rechnen, auch wenn er das offene Fenster
    # nie gesehen hat (24.08.2026).
    grep -q 'ende=[0-9]' "$WARTUNG_DATEI" || exit 1
    kill -0 "${WARTUNG_HERZ:-1}" 2>/dev/null && exit 1
    exit 0
  )
}
pruefe "Wartungsfenster: setzen, nachfassen, Ende vermerken" 0 wf_probe

wf_pfad_kommt_von_docker() {
  (
    source "$WURZEL/scripts/lib/wartungsfenster.sh"
    WARTUNG_FALLBACK_DIR="$WF/fallback"
    WARTUNG_AGENT="gibt-es-nicht-$$"
    # Ohne erreichbaren Container MUSS der Fallback greifen, und zwar genau
    # dorthin und nicht ins Arbeitsverzeichnis.
    [ "$(wartung_pfad)" = "$WF/fallback/wartung.aktiv" ]
  )
}
pruefe "Wartungsfenster: ohne Agent greift der Fallback" 0 wf_pfad_kommt_von_docker

wf_abbruch_raeumt_auf() {
  # Der gefaehrlichste der drei Faelle: ein Lauf bricht mittendrin ab. Am
  # 23.08.2026 um 23:41 blieb die Datei so liegen, weil `pruefstand.sh` keinen
  # `trap` hatte — die Selbstheilung haette eine halbe Stunde geschwiegen.
  local datei
  (
    source "$WURZEL/scripts/lib/wartungsfenster.sh"
    WARTUNG_FALLBACK_DIR="$WF/abbruch"
    WARTUNG_AGENT="gibt-es-nicht-$$"
    trap wartung_aus EXIT
    wartung_an
    exit 7          # irgendetwas geht schief
  )
  datei="$WF/abbruch/wartung.aktiv"
  # Frueher wurde hier geprueft, dass die Datei WEG ist. Seit dem 24.08.2026
  # bleibt sie liegen und traegt `ende=`: ein Abbruch soll den Nachlauf
  # ausloesen, nicht ihn verschlucken. Der Deckel aus
  # SELFHEAL_WARTUNG_MAX_MINUTEN sorgt dafuer, dass eine vergessene Datei die
  # Selbstheilung trotzdem nicht dauerhaft schlafen legt.
  [ -f "$datei" ] && grep -q 'ende=[0-9]' "$datei"
}
pruefe "Wartungsfenster: ein Abbruch vermerkt sein Ende" 0 wf_abbruch_raeumt_auf

# --- stiller-tod.py ---------------------------------------------------------
# Die Pruefung darf NUR anschlagen, wenn `set -e` und `pipefail` zusammenkommen.
# Ohne `pipefail` zaehlt in einer Pipe nur das letzte Glied, und `cut` oder
# `head` geben immer 0 zurueck — dieselbe Zeile ist dann harmlos.
ST="$TMP/st/scripts"
mkdir -p "$ST"
cat > "$ST/streng.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
WER=$(docker ps | grep foo | head -1)
BEISPIEL
pruefe "Stiller Tod: set -e plus pipefail ist rot" 1 python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"

cat > "$ST/streng.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
WER=$(docker ps | grep foo | head -1 || true)
BEISPIEL
pruefe "Stiller Tod: mit Auffangnetz ist gruen" 0 python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"

cat > "$ST/streng.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
local_ist_harmlos() { local wer=$(docker ps | grep foo | head -1); echo "$wer"; }
BEISPIEL
pruefe "Stiller Tod: local faengt den Code ab, also gruen" 0 python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"

cat > "$ST/streng.sh" <<'BEISPIEL'
#!/bin/bash
set -eu
WER=$(docker ps | grep foo | head -1)
BEISPIEL
pruefe "Stiller Tod: ohne pipefail ist gruen" 0 python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"

# `$?` nach einem Befehl, der das Skript unter `set -e` schon beendet hat (J89).
# Auch ohne `pipefail`.
stiller_tod() { # <Beschriftung> <erwartet> <skript>
  printf '#!/bin/bash\n%s\n' "$3" > "$ST/streng.sh"
  pruefe "Stiller Tod: $1" "$2" python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"
}
stiller_tod 'Meldung hinter $? ist rot' 1 $'set -e\ngrund=$(pruefe "$pw")\nif [ $? -ne 0 ]; then echo "$grund"; fi'
stiller_tod 'rc=$? in der naechsten Zeile ist rot' 1 $'set -e\nbefehl\nrc=$?'
stiller_tod 'mit || rc=$? ist gruen' 0 $'set -e\nrc=0\nbefehl || rc=$?'
stiller_tod 'als Bedingung ist gruen' 0 $'set -e\nif befehl; then :\nelse\n  rc=$?\nfi'
stiller_tod 'hinter set +e ist gruen' 0 $'set -e\nset +e\nbefehl\nrc=$?\nset -e'
stiller_tod 'ohne set -e ist gruen' 0 $'set -u\nbefehl\nrc=$?'
stiller_tod 'eine Zuweisung ueber zwei Zeilen zaehlt' 1 $'set -euo pipefail\nX=$(ip link \\\n  | grep eth)'

# `find` meldet "nichts gefunden" mit Rueckgabewert 0, `ls` und `grep` nicht.
# Der erste Wurf der Pruefung hatte `find` im Muster und meldete drei Stellen,
# an denen nichts kaputt war.
cat > "$ST/streng.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
X=$(find . -name "*.snapshot" | head -1)
BEISPIEL
pruefe "Stiller Tod: find ist harmlos, also gruen" 0 python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"

cat > "$ST/streng.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
X=$(ls /pfad/*.tar.gz 2>/dev/null | head -1)
BEISPIEL
pruefe "Stiller Tod: ls ohne Netz ist rot" 1 python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"

# Der Fall, der die Pruefung am 28.08.2026 ihre Glaubwuerdigkeit gekostet
# haette: die Zeile stand in `arasul`, und die suchte sie gar nicht ab.
rm -f "$ST/streng.sh"
cat > "$TMP/st/arasul" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
dash_port=$(grep "^DASHBOARD_PORT=" .env 2>/dev/null | cut -d'=' -f2)
BEISPIEL
pruefe 'Stiller Tod: dieselbe Zeile im Skript arasul ist rot' 1 python3 "$WURZEL/scripts/test/stiller-tod.py" --wurzel "$TMP/st"
rm -r "$TMP/st"

# --- wurzelpfad.py ----------------------------------------------------------
# Ein Skript, das seine eigene Wurzel eine Ebene zu hoch ansetzt, sucht seine
# Dateien in `scripts/` und findet keine. Am 28.08.2026 brach der Bootstrap auf
# jedem frischen Geraet genau daran ab.
WP="$TMP/wp/scripts/validate"
mkdir -p "$WP"
cat > "$WP/pruefer.sh" <<'BEISPIEL'
#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
BEISPIEL
pruefe "Wurzelpfad: zwei Ebenen bei zwei Ebenen Tiefe ist gruen" 0 \
  python3 "$WURZEL/scripts/test/wurzelpfad.py" --wurzel "$TMP/wp"

cat > "$WP/pruefer.sh" <<'BEISPIEL'
#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BEISPIEL
pruefe "Wurzelpfad: eine Ebene zu wenig ist rot" 1 \
  python3 "$WURZEL/scripts/test/wurzelpfad.py" --wurzel "$TMP/wp"

# Beide Schreibweisen zaehlen gleich, und `dirname` ueber `BASH_SOURCE` zaehlt
# einmal weniger -- das innerste macht aus dem Dateinamen ihr Verzeichnis.
cat > "$WP/pruefer.sh" <<'BEISPIEL'
#!/bin/bash
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BEISPIEL
pruefe "Wurzelpfad: die Kurzform ueber BASH_SOURCE ist gruen" 0 \
  python3 "$WURZEL/scripts/test/wurzelpfad.py" --wurzel "$TMP/wp"

cat > "$WP/pruefer.sh" <<'BEISPIEL'
#!/bin/bash
PROJECT_ROOT="${ARASUL_REPO_DIR:-$(git rev-parse --show-toplevel)}"
BEISPIEL
pruefe "Wurzelpfad: eine Wurzel ohne Selbstbezug bleibt ungemessen" 0 \
  python3 "$WURZEL/scripts/test/wurzelpfad.py" --wurzel "$TMP/wp"

# Ein Skript im Wurzelverzeichnis geht keine Ebene hoch -- und `arasul` heisst
# nicht `.sh`, wird aber trotzdem gelesen.
rm -f "$WP/pruefer.sh"
cat > "$TMP/wp/arasul" <<'BEISPIEL'
#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WURZEL="$(dirname "$SCRIPT_DIR")"
BEISPIEL
pruefe "Wurzelpfad: eine Ebene zuviel im Wurzelverzeichnis ist rot" 1 \
  python3 "$WURZEL/scripts/test/wurzelpfad.py" --wurzel "$TMP/wp"

# Ein ORDNER, der wie ein Skript heisst. Am Orin legte Docker unter `data/`
# eine fehlende Bind-Quelle namens `healthcheck.sh` als Verzeichnis an; der
# Waechter las sie als Datei und starb an einem IsADirectoryError -- der
# Pruefer stolperte, nicht das Gepruefte.
rm -f "$TMP/wp/arasul"
mkdir -p "$TMP/wp/data/healthcheck.sh"
pruefe "Wurzelpfad: ein Ordner mit Skriptnamen wird uebersprungen" 0 \
  python3 "$WURZEL/scripts/test/wurzelpfad.py" --wurzel "$TMP/wp"
rm -r "$TMP/wp"

# --- rohrbruch.py -----------------------------------------------------------
# Der Schwesterfall zu stiller-tod: dort traegt `pipefail` eine 1 aus der Pipe
# heraus (nichts gefunden), hier eine 141 (Rohr zerrissen). Die Pruefung darf
# nur anschlagen, wo der Wert der Pipe wirklich die Antwort ist.
RB="$TMP/rb/scripts"
mkdir -p "$RB"
cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -uo pipefail
if docker logs "$B" 2>&1 | grep -q 'ready to accept'; then echo da; fi
BEISPIEL
pruefe "Rohrbruch: | grep -q unter pipefail ist rot" 1 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -uo pipefail
if grep -q 'ready to accept' <<<"$(docker logs "$B" 2>&1)"; then echo da; fi
BEISPIEL
pruefe "Rohrbruch: der Hier-String ist gruen" 0 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

# Ohne pipefail zaehlt nur das letzte Glied, und grep gibt 0 zurueck.
cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -eu
if docker logs "$B" 2>&1 | grep -q 'ready to accept'; then echo da; fi
BEISPIEL
pruefe "Rohrbruch: ohne pipefail ist gruen" 0 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -uo pipefail
if ls /pfad | head -1; then echo da; fi
BEISPIEL
pruefe "Rohrbruch: | head in einer Bedingung ist rot" 1 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
X=$(ls /pfad | head -1 || true)
BEISPIEL
pruefe "Rohrbruch: mit Auffangnetz ist gruen" 0 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
X=$(ls /pfad | head -1)
BEISPIEL
pruefe "Rohrbruch: Zuweisung ohne Netz unter set -e ist rot" 1 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

# Der Rueckgabewert ist hier der von `[`, nicht der der Pipe. Der erste Wurf
# der Pruefung hat genau diese Zeile gemeldet, und es war nichts kaputt.
cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -euo pipefail
kleiner() { [ "$(printf '%s\n' "$2" "$1" | sort -V | head -n1)" = "$2" ]; }
BEISPIEL
pruefe "Rohrbruch: Pipe in einer Ersetzung in [ ] ist gruen" 0 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

# Ein Beispiel IN einem Here-Dokument ist Text, kein Code.
cat > "$RB/rohr.sh" <<'BEISPIEL'
#!/bin/bash
set -uo pipefail
cat > /tmp/anleitung <<'ENDE'
So bitte NICHT: docker logs x | grep -q fertig
ENDE
BEISPIEL
pruefe "Rohrbruch: im Here-Dokument zaehlt nicht" 0 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

# In `.github/` gilt heute kein pipefail: GitHub startet `run:` mit
# `bash -e {0}`. Mit `shell: bash` wird daraus `bash -eo pipefail {0}`, und
# dann gilt dort alles, was oben steht. Das Wort allein — etwa im Kommentar,
# der genau das erklaert — darf sich NICHT melden.
mkdir -p "$TMP/rb/.github/workflows"
cat > "$TMP/rb/.github/workflows/lauf.yml" <<'BEISPIEL'
jobs:
  a:
    steps:
      # Ohne pipefail zaehlt nur das letzte Glied der Pipe.
      - run: docker logs x | grep -q fertig
BEISPIEL
pruefe "Rohrbruch: .github ohne shell bash ist gruen" 0 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"

cat > "$TMP/rb/.github/workflows/lauf.yml" <<'BEISPIEL'
jobs:
  a:
    steps:
      - shell: bash
        run: docker logs x | grep -q fertig
BEISPIEL
pruefe "Rohrbruch: .github mit shell bash ist rot" 1 python3 "$WURZEL/scripts/test/rohrbruch.py" --wurzel "$TMP/rb"
rm -r "$TMP/rb"

# --- routenregeln.py --------------------------------------------------------
RR="$TMP/rr/apps/dashboard-backend/src/routes"
mkdir -p "$RR"
cat > "$RR/sauber.js" <<'BEISPIEL'
router.get('/heartbeat', (req, res) => { res.json({ ok: true }); });
router.post(
  '/hochladen',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    throw new ValidationError('kein Feld');
  })
);
BEISPIEL
pruefe "Routenregeln: sauberer Code ist gruen" 0 python3 "$WURZEL/scripts/test/routenregeln.py" --wurzel "$TMP/rr"

cat > "$RR/wirft.js" <<'BEISPIEL'
router.get(
  '/liste',
  asyncHandler(async (req, res) => {
    throw new Error('kaputt');
  })
);
BEISPIEL
pruefe "Routenregeln: throw new Error ist rot" 1 python3 "$WURZEL/scripts/test/routenregeln.py" --wurzel "$TMP/rr"
rm "$RR/wirft.js"

cat > "$RR/nackt.js" <<'BEISPIEL'
router.get('/liste', async (req, res) => {
  const daten = await service.holen();
  res.json(daten);
});
BEISPIEL
pruefe "Routenregeln: async ohne asyncHandler ist rot" 1 python3 "$WURZEL/scripts/test/routenregeln.py" --wurzel "$TMP/rr"
rm "$RR/nackt.js"

# Ein synchroner Handler braucht keinen asyncHandler. Wuerde die Pruefung ihn
# melden, waeren sieben echte Routen im Repo rot, und sie wuerde abgeschaltet.
cat > "$RR/synchron.js" <<'BEISPIEL'
router.get('/_meta', (req, res) => {
  res.json({ name: 'x' });
});
BEISPIEL
pruefe "Routenregeln: synchroner Handler ist gruen" 0 python3 "$WURZEL/scripts/test/routenregeln.py" --wurzel "$TMP/rr"
rm -r "$TMP/rr"

# --- rollenregeln.py --------------------------------------------------------
# Jede montierte Route prueft eine Rolle, oder sie steht mit Grund in
# OEFFENTLICH. Der Wegwerfbaum braucht eine index.js, weil der Waechter den
# Montagepfad daraus liest; eine nicht montierte Datei zaehlt nicht.
RO="$TMP/ro/apps/dashboard-backend/src/routes"
mkdir -p "$RO"
cat > "$RO/index.js" <<'BEISPIEL'
router.use('/dinge', require('./dinge'));
BEISPIEL
cat > "$RO/dinge.js" <<'BEISPIEL'
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    res.json({ data: [] });
  })
);
router.get(
  '/meine',
  requireAuth,
  requireRole('admin', 'mitarbeiter'),
  asyncHandler(async (req, res) => {
    res.json({ data: [] });
  })
);
BEISPIEL
pruefe "Rollenregeln: jede Route mit requireRole ist gruen" 0 python3 "$WURZEL/scripts/test/rollenregeln.py" --wurzel "$TMP/ro"

cat >> "$RO/dinge.js" <<'BEISPIEL'
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: {} });
  })
);
BEISPIEL
pruefe "Rollenregeln: eine Route nur mit requireAuth ist rot" 1 python3 "$WURZEL/scripts/test/rollenregeln.py" --wurzel "$TMP/ro"

cat > "$RO/dinge.js" <<'BEISPIEL'
router.use(requireAuth, requireRole('admin'));
router.get('/', asyncHandler(async (req, res) => res.json({ data: [] })));
BEISPIEL
pruefe "Rollenregeln: router.use mit requireRole deckt die Datei" 0 python3 "$WURZEL/scripts/test/rollenregeln.py" --wurzel "$TMP/ro"

cat > "$RO/dinge.js" <<'BEISPIEL'
router.post('/melden', requireApiKey, asyncHandler(async (req, res) => res.json({ ok: true })));
BEISPIEL
pruefe "Rollenregeln: API-Schluessel ist ein eigener Schutz" 0 python3 "$WURZEL/scripts/test/rollenregeln.py" --wurzel "$TMP/ro"
rm -r "$TMP/ro"

# --- bausteine.py -----------------------------------------------------------
BAU="$TMP/bau/apps/dashboard-frontend/src/features/beispiel"
mkdir -p "$BAU"
echo 'export const A = () => <p>nichts</p>;' > "$BAU/Sauber.tsx"
pruefe "Bausteine: sauberer Code ist gruen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"

for schreibweise in 'role="dialog"' "role='dialog'" "role={'dialog'}" 'role={"dialog"}'; do
  printf 'export const B = () => <div %s />;\n' "$schreibweise" > "$BAU/Dialog.tsx"
  pruefe "Bausteine: $schreibweise ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
done
rm "$BAU/Dialog.tsx"

echo 'export const C = () => <h1>Titel</h1>;' > "$BAU/Titel.tsx"
pruefe "Bausteine: <h1> von Hand ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/Titel.tsx"

# Der Suchbereich: bis zum 20.08.2026 blieb alles ausser features/ und
# components/layout/ ungeprueft, und genau darin sass ein handgebauter Dialog.
TIEF="$TMP/bau/apps/dashboard-frontend/src/components/editor"
mkdir -p "$TIEF"
echo 'export const D = () => <div role="dialog" />;' > "$TIEF/Tief.tsx"
pruefe "Bausteine: auch ausserhalb von features/ wird gesucht" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$TIEF/Tief.tsx"

# components/ui/ ist seit H5 NICHT mehr ausgenommen. Bis H4 standen dort die
# Bausteine selbst, und ein Waechter, der `FilterBar` meldet, weil `FilterBar`
# eine Tab-Leiste ist, meldet die Loesung als Problem. Sie stehen dort nicht
# mehr -- damit faellt der Grund, und ein Ordner, in dem die Regel nicht gilt,
# ist der Ort, an dem der naechste zweite Baustein entsteht.
UI="$TMP/bau/apps/dashboard-frontend/src/components/ui"
mkdir -p "$UI"
echo 'export const E = () => <div role="dialog" />;' > "$UI/Handdialog.tsx"
pruefe "Bausteine: components/ui ist nicht mehr ausgenommen" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$UI/Handdialog.tsx"

# Regel 5 und 6 (Phase H3): kein Name der Bibliothek zweimal, kein Primitiv
# ohne Schaustueck. Beide brauchen eine Bibliothek IM Pruefbaum -- ohne sie
# schweigt der Waechter, und ein Selbsttest gegen einen Baum ohne den
# gepruefte Gegenstand belegt nichts.
DUP="$TMP/bau/packages/marken/src/primitive"
SCHAU="$TMP/bau/apps/dashboard-frontend/src/features/entwickler"
mkdir -p "$DUP" "$SCHAU"
printf 'export { Knopf } from "./knopf";\n' > "$DUP/index.ts"
printf 'export function Knopf() { return null; }\n' > "$DUP/knopf.tsx"
printf '<Schaustueck name="Knopf" satz="x" />\n' > "$SCHAU/Schauseite.tsx"
pruefe "Bausteine: Bibliothek mit Schaustueck ist gruen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"

printf 'export function Knopf() { return null; }\n' > "$BAU/ZweiterKnopf.tsx"
pruefe "Bausteine: derselbe Name zweimal ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/ZweiterKnopf.tsx"

printf "import { Knopf } from '@/components/ui/shadcn/button';\n" > "$BAU/AlterPfad.tsx"
pruefe "Bausteine: der alte shadcn-Pfad ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/AlterPfad.tsx"

printf 'export function Schalter() { return null; }\n' > "$DUP/schalter.tsx"
pruefe "Bausteine: ein Primitiv ohne Schaustueck ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$DUP/schalter.tsx"

# Regel 7 (Auftrag farben-blau-grau-rot, 30.08.2026): keine Farbe ausserhalb
# der Palette. Drei Stellen, drei Proben -- und eine vierte dafuer, dass Blau,
# Rot und Grau durchgehen, sonst misst der Waechter die Palette selbst rot.
printf 'export const F = () => <p className="text-green-500">ok</p>;\n' > "$BAU/Gruen.tsx"
pruefe "Bausteine: eine gruene Tailwind-Klasse ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/Gruen.tsx"

printf 'export const G = () => <p style={{ color: "#10b981" }}>ok</p>;\n' > "$BAU/Hex.tsx"
pruefe "Bausteine: ein Hex im TSX ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/Hex.tsx"

BAU_CSS="$TMP/bau/apps/dashboard-frontend/src/index.css"
printf ':root {\n  --meins: #2d8fd9;\n  --rot: #ef4444;\n  --grau: rgba(16, 16, 16, 0.1);\n}\n' > "$BAU_CSS"
# Seit dem 04.10.2026 (pruefung-einheit-umlaute) ist auch ein Token mit Hex in
# index.css rot: die Farbe steht in theme.css, nicht als Kopie daneben.
pruefe "Bausteine: ein Token mit Hex in index.css ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf ':root {\n  --meins: var(--primary);\n}\n.ding {\n  color: var(--meins);\n}\n' > "$BAU_CSS"
pruefe "Bausteine: ein Token ohne Farbwert in index.css ist gruen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf ':root {\n  --kopie: rgba(16, 16, 16, 0.1);\n}\n' > "$BAU_CSS"
pruefe "Bausteine: ein rgba() als Token in index.css ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf ':root {\n  --warnung: #f59e0b;\n}\n' > "$BAU_CSS"
pruefe "Bausteine: ein oranger Token in index.css ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf '.ding {\n  color: #2d8fd9;\n}\n' > "$BAU_CSS"
pruefe "Bausteine: ein Hex in einer Regel ausserhalb von theme.css ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU_CSS"

# theme.css ist die Quelle und darf Hex tragen -- aber kein Gruen.
BAU_THEME="$TMP/bau/packages/marken/src/theme.css"
printf ':root {\n  --primary: #2d8fd9;\n}\n' > "$BAU_THEME"
pruefe "Bausteine: ein Hex in theme.css ist gruen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf ':root {\n  --success: #10b981;\n}\n' > "$BAU_THEME"
pruefe "Bausteine: ein gruener Token in theme.css ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU_THEME"

# Regel 8 (04.10.2026): drei Groessen, zwei Gewichte. Jede erlaubte Klasse
# geht durch, jede andere faellt, und eine Farbklasse mit `text-` ist keine
# Groesse.
printf 'export const H = () => <p className="text-xs text-sm text-lg font-normal font-medium text-foreground text-center">ok</p>;\n' > "$BAU/Masse.tsx"
pruefe "Bausteine: die drei Groessen und zwei Gewichte sind gruen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
for klasse in text-base text-ui-xs text-ui-sm text-xl text-2xl 'text-[11px]' font-semibold font-bold md:text-base; do
  printf 'export const H = () => <p className="%s">x</p>;\n' "$klasse" > "$BAU/Masse.tsx"
  pruefe "Bausteine: $klasse ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
done
printf '// text-base steht hier nur im Kommentar\nexport const H = () => <p className="text-sm">x</p>;\n' > "$BAU/Masse.tsx"
pruefe "Bausteine: eine Klasse im Kommentar ist gruen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/Masse.tsx"

# Regel 9 (04.10.2026): eine Stelle in der Navigation. Die Leiste darf, ein
# Knopf in einer Seite nicht, und ein Sprung per Adresse auch nicht.
WS="$TMP/bau/apps/dashboard-frontend/src/features/workspace"
mkdir -p "$WS"
printf "export const L = ({ oeffne }) => <button onClick={() => oeffne({ type: 'settings' })}>x</button>;\n" > "$WS/SchalenKopf.tsx"
pruefe "Bausteine: der Kopf der Schale darf eine Ansicht oeffnen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf "export const Z = ({ oeffne }) => <button onClick={() => oeffne({ type: 'settings' })}>Einstellungen</button>;\n" > "$BAU/ZweiteTuer.tsx"
pruefe "Bausteine: eine zweite Tuer in die Ansicht ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf "export const Z = ({ oeffne }) => <button onClick={() => oeffne(\n  {\n    type: 'verwaltung' })}>x</button>;\n" > "$BAU/ZweiteTuer.tsx"
pruefe "Bausteine: auch ueber Zeilen gebrochen ist sie rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf "export const Z = ({ navigate }) => <button onClick={() => navigate('/workspace/verwaltung')}>x</button>;\n" > "$BAU/ZweiteTuer.tsx"
pruefe "Bausteine: ein Sprung per navigate ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/ZweiteTuer.tsx" "$WS/SchalenKopf.tsx"
# Regel 10: Symbole nur ueber die Bibliothek.
printf "import { Trash2 } from '@marken/symbole';\nexport const S = () => <Trash2 />;\n" > "$BAU/Symbol.tsx"
pruefe "Bausteine: ein Symbol aus @marken/symbole ist gruen" 0 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf "import { Trash2 } from 'lucide-react';\nexport const S = () => <Trash2 />;\n" > "$BAU/Symbol.tsx"
pruefe "Bausteine: ein freier Import von lucide-react ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
printf "export const S = () => import('lucide-react/dist/esm/icons/index.js');\n" > "$BAU/Symbol.tsx"
pruefe "Bausteine: auch ein nachgeladener Import ist rot" 1 python3 "$WURZEL/scripts/test/bausteine.py" --pfad "$TMP/bau"
rm "$BAU/Symbol.tsx"

# --- modellnamen.py ---------------------------------------------------------
MOD="$TMP/mod/apps/dashboard-frontend/src/features/beispiel"
mkdir -p "$MOD"

# Ohne Modellbezug ist "m.name" ein Flow oder eine Datei, kein Befund.
echo 'export const A = ({ m }) => <span>{m.name}</span>;' > "$MOD/Fremd.tsx"
pruefe "Namensregister: Datei ohne Modellbezug bleibt still" 0 python3 "$WURZEL/scripts/test/modellnamen.py" --pfad "$TMP/mod"

printf 'import type { CatalogModel } from "x";\nexport const B = ({ model }: { model: CatalogModel }) => <span>{model.name}</span>;\n' > "$MOD/Roh.tsx"
pruefe "Namensregister: {model.name} in einer Modellflaeche ist rot" 1 python3 "$WURZEL/scripts/test/modellnamen.py" --pfad "$TMP/mod"

printf 'import type { CatalogModel } from "x";\nexport const B = ({ model }: { model: CatalogModel }) => <span>{modellAnzeigeName(model)}</span>;\n' > "$MOD/Roh.tsx"
pruefe "Namensregister: ueber modellAnzeigeName ist gruen" 0 python3 "$WURZEL/scripts/test/modellnamen.py" --pfad "$TMP/mod"
rm "$MOD/Roh.tsx"

printf 'const x = "/models/catalog";\nconst y = modelName || modelId;\n' > "$MOD/Rueckfall.ts"
pruefe "Namensregister: Rueckfall auf die Kennung ist rot" 1 python3 "$WURZEL/scripts/test/modellnamen.py" --pfad "$TMP/mod"
rm "$MOD/Rueckfall.ts"

# Das Register selbst darf, es ist die Quelle.
mkdir -p "$TMP/mod/apps/dashboard-frontend/src/utils"
printf 'export interface ModellAnzeige { id: string }\nexport const f = (m) => m.name;\n' > "$TMP/mod/apps/dashboard-frontend/src/utils/modelDisplay.ts"
pruefe "Namensregister: das Register selbst bleibt ausgenommen" 0 python3 "$WURZEL/scripts/test/modellnamen.py" --pfad "$TMP/mod"

# --- einheiten.py -----------------------------------------------------------
EIN="$TMP/ein/apps/dashboard-frontend/src/features/beispiel"
mkdir -p "$EIN"

echo 'export const A = () => <span>{formatBytes(x)}</span>;' > "$EIN/Sauber.tsx"
pruefe "Einheiten: ueber die gemeinsame Funktion ist gruen" 0 python3 "$WURZEL/scripts/test/einheiten.py" --pfad "$TMP/ein"

printf 'const s = `${(b / 1024 / 1024).toFixed(1)} MB`;\n' > "$EIN/Eigen.tsx"
pruefe "Einheiten: eigene 1024er-Rechnung mit Etikett ist rot" 1 python3 "$WURZEL/scripts/test/einheiten.py" --pfad "$TMP/ein"
rm "$EIN/Eigen.tsx"

printf 'const s = `${(b / 1_000_000).toFixed(0)} MB`;\n' > "$EIN/Eigen.ts"
pruefe "Einheiten: eigene Tausender-Rechnung mit Etikett ist rot" 1 python3 "$WURZEL/scripts/test/einheiten.py" --pfad "$TMP/ein"
rm "$EIN/Eigen.ts"

# Eine Grenze ohne Beschriftung ist keine Anzeige.
printf 'const MAX_FILE_SIZE = 50 * 1024 * 1024;\n' > "$EIN/Grenze.ts"
pruefe "Einheiten: eine Grenze ohne Etikett bleibt still" 0 python3 "$WURZEL/scripts/test/einheiten.py" --pfad "$TMP/ein"
rm "$EIN/Grenze.ts"

# Die beiden Quellen selbst duerfen rechnen.
mkdir -p "$TMP/ein/apps/dashboard-frontend/src/utils"
printf 'export const f = (b) => `${(b / 1024).toFixed(0)} KB`;\n' > "$TMP/ein/apps/dashboard-frontend/src/utils/formatting.ts"
pruefe "Einheiten: die Quelle selbst bleibt ausgenommen" 0 python3 "$WURZEL/scripts/test/einheiten.py" --pfad "$TMP/ein"

# --- gedankenstriche.py, SQL-Teil (Plan 023 D5) ------------------------------
SQL="$TMP/sql/services/postgres/init"
mkdir -p "$SQL"

printf "UPDATE t SET beschreibung = 'Ein Modell, schnell und klein.';\n" > "$SQL/153_probe.sql"
pruefe "Striche: sauberer Katalogtext ist gruen" 0 python3 "$WURZEL/scripts/test/gedankenstriche.py" --pfad "$TMP/sql"

printf "UPDATE t SET beschreibung = 'Ein Modell — schnell und klein.';\n" > "$SQL/153_probe.sql"
pruefe "Striche: Trenner in einem Katalogtext ist rot" 1 python3 "$WURZEL/scripts/test/gedankenstriche.py" --pfad "$TMP/sql"

printf -- "-- Ein Kommentar — mit Trenner, das ist erlaubt.\nSELECT 1;\n" > "$SQL/153_probe.sql"
pruefe "Striche: im SQL-Kommentar bleibt es still" 0 python3 "$WURZEL/scripts/test/gedankenstriche.py" --pfad "$TMP/sql"
rm "$SQL/153_probe.sql"

# Angewandte Migrationen werden nicht mehr geaendert, ihre Pruefsumme steht im
# Migrationsbuch. Deshalb gilt die Regel erst ab der Nummerngrenze. Geprueft
# wird die Grenze von beiden Seiten, sonst verschiebt sie sich unbemerkt.
printf "UPDATE t SET beschreibung = 'Ein Modell — schnell und klein.';\n" > "$SQL/090_alt.sql"
pruefe "Striche: alte Migrationen bleiben ausgenommen" 0 python3 "$WURZEL/scripts/test/gedankenstriche.py" --pfad "$TMP/sql"
rm "$SQL/090_alt.sql"

printf "UPDATE t SET beschreibung = 'Ein Modell — schnell und klein.';\n" > "$SQL/151_grenze_darunter.sql"
pruefe "Striche: eine Nummer unter der Grenze bleibt still" 0 python3 "$WURZEL/scripts/test/gedankenstriche.py" --pfad "$TMP/sql"
rm "$SQL/151_grenze_darunter.sql"

printf "UPDATE t SET beschreibung = 'Ein Modell — schnell und klein.';\n" > "$SQL/152_grenze.sql"
pruefe "Striche: genau auf der Grenze ist rot" 1 python3 "$WURZEL/scripts/test/gedankenstriche.py" --pfad "$TMP/sql"
rm "$SQL/152_grenze.sql"
# -----------------------------------------------------------------------------
# Pfadfilter (aus der Review von #454)
# -----------------------------------------------------------------------------
# Der Waechter liest den grep-Ausdruck und die Bild-Matrix aus
# .github/workflows/test.yml. Beides kann jemand aendern, ohne an ihn zu denken.
# Geprueft wird deshalb an einer Kopie des echten Workflows, dass er die zwei
# Faelle findet, die wirklich weh tun: eine fehlende Kopierquelle im Filter, und
# ein Filter, den es gar nicht mehr gibt.
PF="$TMP/pfadfilter"
mkdir -p "$PF/.github/workflows"
# Ohne 2>/dev/null: schlaegt das Kopieren fehl, will man den Grund sehen und
# nicht eine verwirrende Folgemeldung aus pfadfilter.py. Aus der Review von #454.
cp -R "$WURZEL/apps" "$WURZEL/services" "$PF/"
mkdir -p "$PF/packages" "$PF/libs" "$PF/scripts/deploy"
cp "$WURZEL/.github/workflows/test.yml" "$PF/.github/workflows/test.yml"
# Seit J31 liest derselbe Waechter auch die Tabelle des Deploys: sie ist eine
# Behauptung ueber DIESE Dockerfiles, und sie war es falsch.
cp "$WURZEL/scripts/deploy/deploy-local.sh" "$PF/scripts/deploy/deploy-local.sh"

pruefe "Pfadfilter: der echte Workflow ist gruen" 0 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"

# libs/ raus: libs/shared-python wird in beide Python-Images kopiert.
sed -i.sicherung 's#packages/|libs/|#packages/|#' "$PF/.github/workflows/test.yml"
pruefe "Pfadfilter: fehlende Kopierquelle ist rot" 1 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"
mv "$PF/.github/workflows/test.yml.sicherung" "$PF/.github/workflows/test.yml"

# Mehrzeiliges COPY: die Fortsetzungszeile muss gelesen werden. Wuerde sie
# uebergangen, meldete der Waechter einfach weniger Quellen und bliebe gruen,
# also genau das stille Loch, gegen das er gebaut ist. Aus der Review von #454.
printf 'COPY \\\n  sonstiges/hilfsmittel \\\n  ./ziel/\n' \
  >> "$PF/apps/dashboard-backend/Dockerfile"
pruefe "Pfadfilter: mehrzeiliges COPY wird gelesen" 1 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"
cp "$WURZEL/apps/dashboard-backend/Dockerfile" "$PF/apps/dashboard-backend/Dockerfile"

# `COPY . .` kopiert den ganzen Kontext. Vorher wurde die Quelle durch ein
# lstrip("./") zu einer leeren Zeichenkette und fiel still weg. Aus der Review
# von #454.
printf 'COPY . .\n' >> "$PF/apps/dashboard-backend/Dockerfile"
pruefe "Pfadfilter: COPY des ganzen Kontexts ist rot" 1 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"
cp "$WURZEL/apps/dashboard-backend/Dockerfile" "$PF/apps/dashboard-backend/Dockerfile"

# Kein Ausdruck mehr: der Waechter muss sich melden, statt Ruhe zu geben.
sed -i.sicherung "s|grep -qE '[^']*'|grep -q platzhalter|" "$PF/.github/workflows/test.yml"
pruefe "Pfadfilter: verschwundener Ausdruck ist rot" 1 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"
mv "$PF/.github/workflows/test.yml.sicherung" "$PF/.github/workflows/test.yml"

# Genau ein „CI Summary" (J35, 25.09.2026, PR #774). Die drei Faelle, die das
# Loch wieder aufmachen: ein zweiter Traeger des Namens, ein Pfadfilter am
# Ausloeser, ein Job, auf den die Zusammenfassung nicht wartet.
pruefe "CI Summary: der echte Workflow ist gruen" 0 \
  python3 "$WURZEL/scripts/test/ci-summary.py" --pfad "$PF"
printf 'on: pull_request\njobs:\n  leer:\n    name: CI Summary\n    runs-on: ubuntu-latest\n' \
  > "$PF/.github/workflows/doku-summary.yml"
pruefe "CI Summary: ein zweiter Workflow mit dem Namen ist rot" 1 \
  python3 "$WURZEL/scripts/test/ci-summary.py" --pfad "$PF"
rm "$PF/.github/workflows/doku-summary.yml"
sed -i.sicherung "s|^    branches: \[main\]$|    branches: [main]\n    paths-ignore: ['docs/**']|" "$PF/.github/workflows/test.yml"
pruefe "CI Summary: paths-ignore am Ausloeser ist rot" 1 \
  python3 "$WURZEL/scripts/test/ci-summary.py" --pfad "$PF"
mv "$PF/.github/workflows/test.yml.sicherung" "$PF/.github/workflows/test.yml"
sed -i.sicherung '/^        dead-code,$/d' "$PF/.github/workflows/test.yml"
pruefe "CI Summary: ein Job fehlt in needs ist rot" 1 \
  python3 "$WURZEL/scripts/test/ci-summary.py" --pfad "$PF"
mv "$PF/.github/workflows/test.yml.sicherung" "$PF/.github/workflows/test.yml"

# Die Tabelle des Deploys (J31, 29.08.2026). Der Fall, der wirklich passiert
# ist: `packages/marken/` liegt im Image des Frontends, die Tabelle schickte
# `packages/` an das Backend, der Deploy meldete Erfolg und das Geraet lief
# weiter mit dem alten CSS. Ein Deploy, der zu wenig baut, ist gruen.
sed -i.sicherung '/\["packages\/marken\/"\]/d' "$PF/scripts/deploy/deploy-local.sh"
pruefe "Pfadfilter: ein Pfad ohne seinen Dienst im Deploy ist rot" 1 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"
mv "$PF/scripts/deploy/deploy-local.sh.sicherung" "$PF/scripts/deploy/deploy-local.sh"

# Ein Pfad, der in ZWEI Images liegt, muss auch zwei Dienste nennen. Bis J31
# stand `packages/` nur beim Backend, obwohl die damaligen geteilten Schemas in
# beiden Apps lagen -- derselbe Fehler, nur unauffaelliger. Heute liegt die
# `package.json` des Backends in beiden Images.
sed -i.sicherung 's|\["apps/dashboard-backend/package.json"\]="dashboard-backend dashboard-frontend"|["apps/dashboard-backend/package.json"]="dashboard-backend"|' \
  "$PF/scripts/deploy/deploy-local.sh"
pruefe "Pfadfilter: ein Pfad in zwei Images mit nur einem Dienst ist rot" 1 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"
mv "$PF/scripts/deploy/deploy-local.sh.sicherung" "$PF/scripts/deploy/deploy-local.sh"

# Und die Tabelle muss ueberhaupt auffindbar sein: wird der Deploy umgebaut,
# meldet sich der Waechter, statt still nichts mehr zu pruefen.
sed -i.sicherung 's|declare -A PATH2SVC=(|declare -A ANDERSHERUM=(|' \
  "$PF/scripts/deploy/deploy-local.sh"
pruefe "Pfadfilter: verschwundene Deploy-Tabelle ist rot" 1 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"
mv "$PF/scripts/deploy/deploy-local.sh.sicherung" "$PF/scripts/deploy/deploy-local.sh"

pruefe "Pfadfilter: nach jeder Reparatur wieder gruen" 0 \
  python3 "$WURZEL/scripts/test/pfadfilter.py" --pfad "$PF"

# --- endpunkte.py -----------------------------------------------------------
# Der Waechter aus Plan 023 K1: meldet ein Endpunkt ohne Zeile in der Doku.
# Beide Richtungen muessen greifen, wie bei der Durchreichung: ein NEUER
# undokumentierter Endpunkt ist rot, und ein Eintrag in der Schuldenliste, den
# es nicht mehr gibt, ebenfalls. Ohne die zweite Richtung verwahrlost die Liste.
EP="$TMP/endpunkte"
mkdir -p "$EP/apps/dashboard-backend/src/routes" "$EP/docs/api"
printf "router.use('/foo', require('./foo'));\n" \
  > "$EP/apps/dashboard-backend/src/routes/index.js"
printf "router.get('/bar', h);\n" > "$EP/apps/dashboard-backend/src/routes/foo.js"

printf '| Method | Endpoint | Zweck |\n| --- | --- | --- |\n| GET | `/api/foo/bar` | Beispiel |\n' \
  > "$EP/docs/api/API_REFERENCE.md"
pruefe "Endpunkte: ein dokumentierter Endpunkt ist gruen" 0 \
  python3 "$WURZEL/scripts/test/endpunkte.py" --wurzel "$EP"

printf '| Method | Endpoint | Zweck |\n| --- | --- | --- |\n' \
  > "$EP/docs/api/API_REFERENCE.md"
pruefe "Endpunkte: ein undokumentierter Endpunkt ist rot" 1 \
  python3 "$WURZEL/scripts/test/endpunkte.py" --wurzel "$EP"

# Ein anderer Parametername ist derselbe Endpunkt.
printf "router.get('/bar/:projectId', h);\n" > "$EP/apps/dashboard-backend/src/routes/foo.js"
printf '| Method | Endpoint | Zweck |\n| --- | --- | --- |\n| GET | `/api/foo/bar/:id` | Beispiel |\n' \
  > "$EP/docs/api/API_REFERENCE.md"
pruefe "Endpunkte: ein anderer Parametername zaehlt als derselbe Endpunkt" 0 \
  python3 "$WURZEL/scripts/test/endpunkte.py" --wurzel "$EP"

# Eine Ueberschrift zaehlt auch als Beschreibung.
printf '### GET /api/foo/bar/:x\n' > "$EP/docs/api/API_REFERENCE.md"
pruefe "Endpunkte: eine Ueberschrift zaehlt als Beschreibung" 0 \
  python3 "$WURZEL/scripts/test/endpunkte.py" --wurzel "$EP"

# Und die Schuldenliste verwahrlost nicht: ein Eintrag, den es nicht mehr gibt,
# ist rot. Ohne diese Richtung meldete der Waechter Ruhe ueber Endpunkte, die
# laengst dokumentiert sind.
mkdir -p "$EP/scripts/test"
printf 'GET /api/foo/gibtsnicht\n' > "$EP/scripts/test/endpunkte-luecke.txt"
pruefe "Endpunkte: ein veralteter Eintrag in der Schuldenliste ist rot" 1 \
  python3 "$WURZEL/scripts/test/endpunkte.py" --wurzel "$EP"
rm -f "$EP/scripts/test/endpunkte-luecke.txt"

# --- durchreichung.py -------------------------------------------------------
# Der Waechter, der prueft, ob eine dokumentierte Stellschraube den Container
# ueberhaupt erreicht (Plan 023 E1). Beide Richtungen muessen greifen: eine
# neue Luecke ist rot, und eine geschlossene Luecke, die noch in der
# Schuldenliste steht, ebenfalls. Ohne die zweite Richtung verwahrlost die
# Liste, und der Waechter meldet Ruhe ueber Variablen, die es nicht mehr gibt.
DR="$TMP/durch"
mkdir -p "$DR/docs" "$DR/compose" "$DR/apps/dashboard-backend/src"
printf '| Variable | Standard | Zweck |\n| --- | --- | --- |\n| TESTKNOPF | 1 | Beispiel |\n' \
  > "$DR/docs/ENVIRONMENT_VARIABLES.md"
printf 'const x = process.env.TESTKNOPF;\n' > "$DR/apps/dashboard-backend/src/a.js"

printf 'services:\n  backend:\n    environment:\n      TESTKNOPF: ${TESTKNOPF:-1}\n' \
  > "$DR/compose/compose.app.yaml"
pruefe "Durchreichung: eine durchgereichte Variable ist gruen" 0 \
  python3 "$WURZEL/scripts/test/durchreichung.py" --wurzel "$DR"

printf 'services:\n  backend:\n    environment:\n      ANDERES: 1\n' \
  > "$DR/compose/compose.app.yaml"
pruefe "Durchreichung: eine fehlende Variable ist rot" 1 \
  python3 "$WURZEL/scripts/test/durchreichung.py" --wurzel "$DR"

# Die Secret-Form zaehlt: JWT_SECRET kommt als JWT_SECRET_FILE herein.
printf '| Variable | Standard | Zweck |\n| --- | --- | --- |\n| GEHEIMNIS | | Beispiel |\n' \
  > "$DR/docs/ENVIRONMENT_VARIABLES.md"
printf 'const x = process.env.GEHEIMNIS;\n' > "$DR/apps/dashboard-backend/src/a.js"
printf 'services:\n  backend:\n    environment:\n      GEHEIMNIS_FILE: /run/secrets/g\n' \
  > "$DR/compose/compose.app.yaml"
pruefe "Durchreichung: die Secret-Form zaehlt als durchgereicht" 0 \
  python3 "$WURZEL/scripts/test/durchreichung.py" --wurzel "$DR"

# --- datenordner.py ---------------------------------------------------------
# Der Waechter aus dem Fund vom 23.08.2026: legt Docker eine fehlende
# Bind-Quelle selbst an, gehoert sie root, und der Container (uid 1000) kann
# nicht hinein schreiben. Beide Richtungen: eine fehlende Zeile ist rot, eine
# ueberzaehlige harmlos.
DO="$TMP/datenordner"
mkdir -p "$DO/compose"
printf 'services:\n  backend:\n    volumes:\n      - ${DATA_PATH:-../data}/dinge:/arasul/dinge\n' \
  > "$DO/compose/compose.app.yaml"

printf '#!/bin/bash\nmkdir -p data/dinge\n' > "$DO/arasul"
pruefe "Datenordner: ein angelegter Ordner ist gruen" 0 \
  python3 "$WURZEL/scripts/test/datenordner.py" --wurzel "$DO"

printf '#!/bin/bash\nmkdir -p data/anderes\n' > "$DO/arasul"
pruefe "Datenordner: ein nur gemounteter Ordner ist rot" 1 \
  python3 "$WURZEL/scripts/test/datenordner.py" --wurzel "$DO"

# Die Klammerform muss aufgeloest werden, sonst meldet der Waechter Fehlalarm.
printf '#!/bin/bash\nmkdir -p data/{anderes,dinge}\n' > "$DO/arasul"
pruefe "Datenordner: die Klammerform zaehlt" 0 \
  python3 "$WURZEL/scripts/test/datenordner.py" --wurzel "$DO"

# --- werksreset-tabellen.py -------------------------------------------------
# Beide Richtungen, und die dritte, an der der erste Anlauf gescheitert ist:
# eine spaeter geloeschte Tabelle darf nicht mehr verlangt werden.
WT="$TMP/werksreset"
mkdir -p "$WT/services/postgres/init" "$WT/apps/dashboard-backend/src/services/werksreset"
LISTE="$WT/apps/dashboard-backend/src/services/werksreset/tabellen.js"

# `bleibt` ist immer da. Ohne sie waere die Menge nach dem DROP leer, und der
# Waechter meldete "keine CREATE TABLE gefunden" — der dritte Fall waere dann
# aus dem falschen Grund rot.
printf 'CREATE TABLE public.bleibt (id int);\nCREATE TABLE public.dinge (id int);\n' \
  > "$WT/services/postgres/init/001_a.sql"
printf "const INHALTE = [\n  ['public.bleibt', 'Bleibt'],\n  ['public.dinge', 'Dinge'],\n];\n" > "$LISTE"
pruefe "Werksreset-Tabellen: eingeordnet ist gruen" 0 \
  python3 "$WURZEL/scripts/test/werksreset-tabellen.py" --wurzel "$WT"

printf "const INHALTE = [\n  ['public.bleibt', 'Bleibt'],\n];\n" > "$LISTE"
pruefe "Werksreset-Tabellen: nicht eingeordnet ist rot" 1 \
  python3 "$WURZEL/scripts/test/werksreset-tabellen.py" --wurzel "$WT"

printf 'DROP TABLE IF EXISTS public.dinge;\n' > "$WT/services/postgres/init/002_weg.sql"
pruefe "Werksreset-Tabellen: eine geloeschte Tabelle zaehlt nicht mehr" 0 \
  python3 "$WURZEL/scripts/test/werksreset-tabellen.py" --wurzel "$WT"

printf 'ALTER TABLE public.bleibt RENAME TO umbenannt;\n' > "$WT/services/postgres/init/003_um.sql"
pruefe "Werksreset-Tabellen: nach einer Umbenennung zaehlt der neue Name" 1 \
  python3 "$WURZEL/scripts/test/werksreset-tabellen.py" --wurzel "$WT"

# --- anleitungen.py ---------------------------------------------------------
# Der Waechter aus Plan 023 K3: haelt README und CLAUDE.md gegen den Code.
# Drei Faelle, drei Arten, wie eine Anleitung still falsch wird.
AN="$TMP/anleitungen"
mkdir -p "$AN/docs" "$AN/compose"
printf 'services:\n  loki:\n    profiles:\n      - monitoring\n  backend:\n    image: x\n' \
  > "$AN/compose/compose.app.yaml"
printf '# Doku\n' > "$AN/docs/INDEX.md"

printf '# Titel\n\nSiehe [Index](docs/INDEX.md) und `docs/INDEX.md`.\n' > "$AN/README.md"
printf '# Titel\n\nNichts Besonderes.\n' > "$AN/CLAUDE.md"
pruefe "Anleitungen: ein gueltiger Verweis ist gruen" 0 \
  python3 "$WURZEL/scripts/test/anleitungen.py" --wurzel "$AN"

printf '# Titel\n\nSiehe [Index](docs/WEGGEZOGEN.md).\n' > "$AN/README.md"
pruefe "Anleitungen: ein Link ins Leere ist rot" 1 \
  python3 "$WURZEL/scripts/test/anleitungen.py" --wurzel "$AN"

printf '# Titel\n\nDer Protokollspeicher `loki` gehoert zum laufenden Geraet.\n' > "$AN/README.md"
pruefe "Anleitungen: ein Dienst hinter einem Profil als laufend ist rot" 1 \
  python3 "$WURZEL/scripts/test/anleitungen.py" --wurzel "$AN"

printf '# Titel\n\nEs gibt keine Befehle unter `docs/commands/`, den Ordner gibt es nicht.\n' \
  > "$AN/README.md"
pruefe "Anleitungen: was ausdruecklich als nicht vorhanden benannt ist, zaehlt nicht" 0 \
  python3 "$WURZEL/scripts/test/anleitungen.py" --wurzel "$AN"

# Make-Ziele: nur in Codeschrift. Der Waechter las bis zum 23.08.2026 jedes
# "make every" aus einem englischen Satz als Makefile-Ziel.
printf 'start:\n\techo x\n' > "$AN/Makefile"
printf '# Titel\n\nRuf `make start` auf.\n' > "$AN/README.md"
pruefe "Anleitungen: ein vorhandenes make-Ziel in Codeschrift ist gruen" 0 \
  python3 "$WURZEL/scripts/test/anleitungen.py" --wurzel "$AN"

printf '# Titel\n\nRuf `make gibtsnicht` auf.\n' > "$AN/README.md"
pruefe "Anleitungen: ein erfundenes make-Ziel in Codeschrift ist rot" 1 \
  python3 "$WURZEL/scripts/test/anleitungen.py" --wurzel "$AN"

printf '# Titel\n\nThat would make every build look newer.\n' > "$AN/README.md"
pruefe "Anleitungen: make im Fliesstext zaehlt nicht" 0 \
  python3 "$WURZEL/scripts/test/anleitungen.py" --wurzel "$AN"
rm -f "$AN/Makefile"

# --- eigenbezug.py ----------------------------------------------------------
# `local` ist ein Befehl, kein Zuweisungsblock: seine Argumente werden ALLE
# ersetzt, bevor er laeuft. Eine zweite Zuweisung darf sich deshalb nicht auf
# die erste derselben Zeile stuetzen. Ohne `local` davor ist genau dieselbe
# Zeile richtig -- die Pruefung muss beides auseinanderhalten.
EB="$TMP/eb/scripts"
mkdir -p "$EB"
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
baue() { local version="$1" ordner="/tmp/paket-$version"; echo "$ordner"; }
BEISPIEL
pruefe "Eigenbezug: local mit Selbstbezug ist rot" 1 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
baue() {
  local version="$1"
  local ordner="/tmp/paket-$version"
  echo "$ordner"
}
BEISPIEL
pruefe "Eigenbezug: auf zwei Zeilen ist gruen" 0 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

# Ohne `local` fuehrt die Shell die Zuweisungen nacheinander aus und ersetzt
# fuer jede erst dann. Diese Zeile ist richtig und darf nicht gemeldet werden.
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
version="$1" ordner="/tmp/paket-$version"
BEISPIEL
pruefe "Eigenbezug: ohne local ist gruen" 0 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

# Zwei Zuweisungen auf einer `local`-Zeile, die einander nichts angehen, sind
# in Ordnung -- der haeufige Fall (`local was="$1" ok="$2"`).
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
pruefe() { local was="$1" ok="$2" detail="${3:-}"; echo "$was $ok $detail"; }
BEISPIEL
pruefe "Eigenbezug: unabhaengige Zuweisungen sind gruen" 0 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

# `export` hat dieselbe Reihenfolge und damit dieselbe Falle.
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
export BASIS="https://localhost" ZIEL="$BASIS/api"
BEISPIEL
pruefe "Eigenbezug: export zaehlt genauso" 1 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

# Die Reihenfolge auf der Zeile hilft nicht: ersetzt wird ALLES, bevor `local`
# laeuft. `b` liest hier ein leeres (oder, schlimmer, ein globales) `$a`.
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
baue() { local ordner="/tmp/paket-$version" version="$1"; echo "$ordner"; }
BEISPIEL
pruefe "Eigenbezug: auch andersherum aufgeschrieben ist rot" 1 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

# Der Selbstbezug ist der haeufige und RICHTIGE Fall: die lokale Kopie bekommt
# den aeusseren Wert. Ihn zu melden hiesse, jedes `local PATH="$PATH:…"`
# anzuschwaerzen -- beim dritten falschen Alarm liest niemand mehr hin.
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
mit_pfad() { local PATH="$PATH:/opt/arasul/bin"; echo "$PATH"; }
BEISPIEL
pruefe "Eigenbezug: die lokale Kopie einer aeusseren Variablen ist gruen" 0 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

# Ein Zweig eines `case` ist eine Befehlsstelle wie jede andere -- der Fehler
# steht dort genauso, und die erste Fassung dieser Pruefung sah ihn nicht.
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
was() {
  case "$1" in
    bau) local version="$2" ordner="/tmp/$version" ;;
  esac
}
BEISPIEL
pruefe "Eigenbezug: ein case-Zweig zaehlt genauso" 1 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"

# Ein Backslash vor dem Dollar macht ihn zu Text. Diese Zeile ist richtig, und
# `shlex` nimmt das Fluchtzeichen weg, bevor die Pruefung hinsieht -- ohne die
# Ausnahme waere sie ein Fehlalarm.
cat > "$EB/lokal.sh" <<'BEISPIEL'
#!/bin/bash
zeige() { local a="$1" b="\$a bleibt Text"; echo "$b"; }
BEISPIEL
pruefe "Eigenbezug: ein gefluchteter Dollar ist kein Bezug" 0 \
  python3 "$WURZEL/scripts/test/eigenbezug.py" --wurzel "$TMP/eb"
rm -r "$TMP/eb"

# --- zeilen.py --------------------------------------------------------------
# Die Messregel der Rueckbau-Phasen (B2 bis B6). Ihr Selbsttest baut einen
# Wegwerfbaum mit bekannten Zeilenzahlen; hier laeuft er mit, damit ein
# Zaehler, der schleichend etwas anderes zaehlt, nicht erst beim Vergleich
# zweier Messungen auffaellt.
pruefe "Zeilen: der Zaehler besteht seinen Selbsttest" 0 \
  python3 "$WURZEL/scripts/test/zeilen.py" --selbsttest

# --- kurzliste.py -----------------------------------------------------------
# Die vier Modelle stehen einmal in config/modelle/kurzliste.json und muessen an
# fuenf weiteren Stellen dasselbe sagen. Der Waechter muss jede einzeln finden;
# ein Waechter, der nur die erste prueft, waere an genau dem Tag still, an dem
# jemand ein Profil vergisst.
KL="$TMP/kl"
kl_baum() {
  rm -rf "$KL"
  mkdir -p "$KL/config/modelle" "$KL/config/platforms" \
    "$KL/services/postgres/init" "$KL/apps/dashboard-backend/src/utils" \
    "$KL/scripts/setup" "$KL/scripts/util" "$KL/scripts/test"
  cat > "$KL/config/modelle/kurzliste.json" <<'BEISPIEL'
{
  "modelle": [
    { "id": "hf.co/wer/Was-GGUF:IQ4_XS", "aufgabe": "text", "standard": true,
      "digest": "sha256:1111111111111111111111111111111111111111111111111111111111111111" },
    { "id": "klein:e4b", "aufgabe": "text", "standard": false,
      "digest": "sha256:2222222222222222222222222222222222222222222222222222222222222222" }
  ]
}
BEISPIEL
  cat > "$KL/services/postgres/init/175_kurzliste_c8.sql" <<'BEISPIEL'
INSERT INTO llm_model_catalog (id) VALUES
  ('hf.co/wer/Was-GGUF:IQ4_XS'), ('klein:e4b');
BEISPIEL
  cat > "$KL/apps/dashboard-backend/src/utils/hardware.js" <<'BEISPIEL'
const STANDARD = 'hf.co/wer/Was-GGUF:IQ4_XS';
const SCHNELL = 'klein:e4b';
module.exports = { STANDARD, SCHNELL };
BEISPIEL
  cat > "$KL/config/platforms/eins.json" <<'BEISPIEL'
{
  "id": "eins",
  "default_model": "hf.co/wer/Was-GGUF:IQ4_XS",
  "models": ["hf.co/wer/Was-GGUF:IQ4_XS", "klein:e4b"]
}
BEISPIEL
  cat > "$KL/scripts/setup/detect-platform.sh" <<'BEISPIEL'
LLM_MODEL=hf.co/wer/Was-GGUF:IQ4_XS
RECOMMENDED_MODELS="hf.co/wer/Was-GGUF:IQ4_XS,klein:e4b"
BEISPIEL
  echo 'KURZLISTE="$WURZEL/config/modelle/kurzliste.json"' > "$KL/scripts/util/modelle-aufraeumen.sh"
  echo 'KURZLISTE="$WURZEL/config/modelle/kurzliste.json"' > "$KL/scripts/test/modelle-abnahme.sh"
  # Die beiden .env-Vorlagen und die zwei Skripte, die daraus eine .env machen.
  # Aus ihnen bekommt ein FRISCHES Geraet sein erstes Modell -- und genau dort
  # stand am 28.08.2026 noch `qwen3:14b`, dreissig Minuten Ladezeit fuer ein
  # Modell, das der Katalog nicht mehr kennt.
  echo 'LLM_MODEL=klein:e4b' > "$KL/.env.example"
  echo 'LLM_MODEL=klein:e4b' > "$KL/.env.template"
  echo 'DEFAULT_LLM_MODEL="${DEFAULT_LLM_MODEL:-klein:e4b}"' > "$KL/scripts/interactive_setup.sh"
  echo 'LLM_MODEL=klein:e4b' > "$KL/scripts/setup/preconfigure.sh"
  mkdir -p "$KL/services/llm-service"
  echo 'DEFAULT_MODEL = os.environ.get("LLM_MODEL", "klein:e4b")' \
    > "$KL/services/llm-service/api_server.py"
  echo 'MODEL_NAME="${LLM_MODEL:-klein:e4b}"' > "$KL/services/llm-service/entrypoint.sh"
  echo 'TEST_MODEL="${LLM_MODEL:-klein:e4b}"' > "$KL/services/llm-service/healthcheck.sh"
  mkdir -p "$KL/compose"
  echo '      LLM_MODEL: ${LLM_MODEL:-klein:e4b}' > "$KL/compose/compose.ai.yaml"
}

kl_baum
pruefe "Kurzliste: alle Stellen einig ist gruen" 0 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
sed -i.bak 's/"klein:e4b"\]/"alt:26b"]/' "$KL/config/platforms/eins.json" && rm -f "$KL/config/platforms/eins.json.bak"
pruefe "Kurzliste: ein Profil mit fremdem Modell ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
sed -i.bak "s/klein:e4b/alt:26b/" "$KL/scripts/setup/detect-platform.sh" && rm -f "$KL/scripts/setup/detect-platform.sh.bak"
pruefe "Kurzliste: RECOMMENDED_MODELS mit fremdem Modell ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
echo "const ALT = 'alt:26b';" >> "$KL/apps/dashboard-backend/src/utils/hardware.js"
pruefe "Kurzliste: eine Kennung zuviel in der Empfehlungskarte ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
echo "-- nur eines" > "$KL/services/postgres/init/175_kurzliste_c8.sql"
pruefe "Kurzliste: eine Migration ohne alle vier ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
echo 'BLEIBEN="hf.co/wer/Was-GGUF:IQ4_XS klein:e4b"' > "$KL/scripts/util/modelle-aufraeumen.sh"
pruefe "Kurzliste: ein Skript mit eigener Kopie der Liste ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
echo 'LLM_MODEL=alt:26b' > "$KL/.env.example"
pruefe "Kurzliste: eine .env-Vorlage mit fremdem Modell ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
echo 'DEFAULT_LLM_MODEL="${DEFAULT_LLM_MODEL:-alt:26b}"' > "$KL/scripts/interactive_setup.sh"
pruefe "Kurzliste: ein Rueckfall mit fremdem Modell ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_baum
rm -f "$KL/.env.example"
pruefe "Kurzliste: eine fehlende .env-Vorlage ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

# Seit J35 (25.09.2026) traegt jeder Eintrag den Digest seines Manifests --
# ohne ihn zeigt eine Kennung wieder auf das, was die Quelle heute liefert.
kl_baum
sed -i.bak 's/"sha256:2222[0-9]*"/"sha256:kurz"/' "$KL/config/modelle/kurzliste.json" \
  && rm -f "$KL/config/modelle/kurzliste.json.bak"
pruefe "Kurzliste: ein Eintrag ohne gueltigen Digest ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

# Und der Standard darf wechseln, ohne 175 anzufassen (eine Migration ist
# unveraenderlich): eine spaetere Migration mit der Marke setzt ihn. Fehlt die
# Marke, kennt der Waechter die Migration nicht; nennt die juengste markierte
# den Standard nicht, gilt am Geraet ein anderer als in der Liste.
kl_neuer_standard() {
  kl_baum
  for datei in config/modelle/kurzliste.json apps/dashboard-backend/src/utils/hardware.js \
    config/platforms/eins.json scripts/setup/detect-platform.sh; do
    sed -i.bak 's#hf.co/wer/Was-GGUF:IQ4_XS#neu:27b-q4#g' "$KL/$datei" && rm -f "$KL/$datei.bak"
  done
}
kl_neuer_standard
printf '%s\n' '-- Waechter: scripts/test/kurzliste.py liest diese Migration.' \
  "INSERT INTO llm_model_catalog (id) VALUES ('neu:27b-q4');" \
  > "$KL/services/postgres/init/186_neuer_standard.sql"
pruefe "Kurzliste: ein neuer Standard in einer markierten spaeteren Migration ist gruen" 0 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_neuer_standard
echo "INSERT INTO llm_model_catalog (id) VALUES ('neu:27b-q4');" \
  > "$KL/services/postgres/init/186_neuer_standard.sql"
pruefe "Kurzliste: ein neuer Standard in einer Migration ohne Marke ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"

kl_neuer_standard
printf '%s\n' '-- Waechter: scripts/test/kurzliste.py liest diese Migration.' \
  "INSERT INTO llm_model_catalog (id) VALUES ('neu:27b-q4');" \
  > "$KL/services/postgres/init/186_neuer_standard.sql"
printf '%s\n' '-- Waechter: scripts/test/kurzliste.py liest diese Migration.' \
  "UPDATE llm_model_catalog SET name = 'x' WHERE id = 'klein:e4b';" \
  > "$KL/services/postgres/init/187_danach.sql"
pruefe "Kurzliste: eine juengste markierte Migration ohne den Standard ist rot" 1 \
  python3 "$WURZEL/scripts/test/kurzliste.py" --wurzel "$KL"
rm -rf "$KL"

# --- zustand.py -------------------------------------------------------------
# Was der Werksreset als Zustand des Geraets loescht, muss die Uebernahme beim
# Update mittragen. Beide Richtungen: ein fehlender Pfad ist rot, ein
# zusaetzlich getragener harmlos.
ZU="$TMP/zustand"
mkdir -p "$ZU/scripts/setup" "$ZU/scripts/lib"

zu_reset() {
  cat > "$ZU/scripts/setup/factory-reset.sh" <<'RESET'
#!/bin/bash
echo "  Loesche Kundendaten und Konfiguration..."
rm -f .env
rm -rf config/geheim/ data/
RESET
}

zu_uebernahme() {
  { echo 'ARASUL_ZUSTAND=('; printf "  '%s'\n" "$@"; echo ')'; } \
    > "$ZU/scripts/lib/installation.sh"
}

zu_reset
zu_uebernahme '.env' 'config/geheim' 'data'
pruefe "Zustand: was der Reset loescht, wird getragen -> gruen" 0 \
  python3 "$WURZEL/scripts/test/zustand.py" --wurzel "$ZU"

zu_uebernahme '.env' 'config/geheim' 'data' 'logs'
pruefe "Zustand: ein zusaetzlich getragener Pfad ist harmlos" 0 \
  python3 "$WURZEL/scripts/test/zustand.py" --wurzel "$ZU"

zu_uebernahme '.env' 'data'
pruefe "Zustand: ein nur geloeschter Pfad ist rot" 1 \
  python3 "$WURZEL/scripts/test/zustand.py" --wurzel "$ZU"

# Der Marker ist die Klammer um den Abschnitt. Verschwindet er, ist der
# Waechter blind — und soll das sagen, statt gruen zu melden.
zu_uebernahme '.env' 'config/geheim' 'data'
printf '#!/bin/bash\nrm -rf data/\n' > "$ZU/scripts/setup/factory-reset.sh"
pruefe "Zustand: ein Reset ohne den Abschnittsmarker ist rot" 1 \
  python3 "$WURZEL/scripts/test/zustand.py" --wurzel "$ZU"
rm -rf "$ZU"

# --- marken.py --------------------------------------------------------------
# Die Rueckfaelle in `marken.css` sind eine KOPIE der Werte aus `index.css`,
# und in der Shell gewinnt immer der Token -- eine veraltete Kopie faellt dort
# nie auf, sondern nur in einer App, die niemand gerade ansieht. Der Waechter
# dagegen ist seit H2 da; hier steht, dass er wirklich zubeisst.
MA="$TMP/marken"
mkdir -p "$MA/packages" "$MA/apps/dashboard-frontend/src"
cp -R "$WURZEL/packages/marken" "$MA/packages/marken"
cp "$WURZEL/apps/dashboard-frontend/src/index.css" "$MA/apps/dashboard-frontend/src/index.css"
MA_CSS="$MA/packages/marken/src/marken.css"
cp "$MA_CSS" "$TMP/marken.css.echt"

pruefe "Marken: die Kopie steht am Original" 0 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"

# Ein Rueckfall, der nicht mehr der Wert seines Tokens ist.
sed -i.bak 's/--ara-akzent: var(--primary, #2560b8)/--ara-akzent: var(--primary, #123456)/' "$MA_CSS"
pruefe "Marken: ein verstellter Rueckfall ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
cp "$TMP/marken.css.echt" "$MA_CSS"

# Das alte Blau, in Token UND Rueckfall -- Punkt 5 bleibt also still, und nur
# der Kontrast (Punkt 9) kann es melden: 3,2:1 auf dem hellen Grund.
MA_THEME="$MA/packages/marken/src/theme.css"
cp "$MA_THEME" "$TMP/theme.css.echt"
sed -i.bak 's/--primary: #2560b8;/--primary: #2d8fd9;/' "$MA_THEME"
sed -i.bak 's/var(--primary, #2560b8)/var(--primary, #2d8fd9)/' "$MA_CSS"
pruefe "Marken: Blau unter 4,5:1 auf dem hellen Grund ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
cp "$TMP/theme.css.echt" "$MA_THEME"
cp "$TMP/marken.css.echt" "$MA_CSS"

# Ein Token, den `index.css` im Dunkeln ueberschreibt und die Bibliothek
# nicht: die App steht dann im dunklen Thema auf einem hellen Wert.
python3 - "$MA_CSS" <<'PY_INNER'
import pathlib, sys
p = pathlib.Path(sys.argv[1])
p.write_text(p.read_text(encoding="utf-8").replace(
    "  --ara-kante: var(--border, rgba(246, 243, 237, 0.1));\n", ""), encoding="utf-8")
PY_INNER
pruefe "Marken: ein fehlender Eintrag im Dunkel-Block ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
cp "$TMP/marken.css.echt" "$MA_CSS"

# Punkt 6 (Phase H3): eine Farbe, die kein Token ist. Zwei Schreibweisen, und
# die zweite ist die unauffaellige -- `bg-black/50` sieht wie eine gewoehnliche
# Utility aus und folgt doch keinem Thema.
MA_BADGE="$MA/packages/marken/src/primitive/badge.tsx"
cp "$MA_BADGE" "$TMP/badge.echt"
sed -i.bak 's/bg-secondary text-foreground/bg-slate-200 text-foreground/' "$MA_BADGE"
pruefe "Marken: eine Klasse aus Tailwinds Palette ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
cp "$TMP/badge.echt" "$MA_BADGE"
sed -i.bak "s/border-border bg-secondary/border-[#123456] bg-secondary/" "$MA_BADGE"
pruefe "Marken: ein Hex in einem Baustein ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
cp "$TMP/badge.echt" "$MA_BADGE"

# Punkt 7: derselbe Name aus beiden Barrels. In JavaScript gewinnt wortlos der
# letzte, und welcher das ist, entscheidet die Reihenfolge zweier Zeilen.
MA_BAUSTEINE="$MA/packages/marken/src/bausteine.ts"
cp "$MA_BAUSTEINE" "$TMP/bausteine.echt"
printf 'export { Button } from "./Karte";\n' >> "$MA_BAUSTEINE"
pruefe "Marken: derselbe Name aus zwei Barrels ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
cp "$TMP/bausteine.echt" "$MA_BAUSTEINE"

# Punkt 8 (Phase H6): die Beispielapp nennt die Fassung, die sie beim
# Einspielen wirklich bekommt. Ohne den Punkt haette die Auskunft, um die es
# in H6 geht, ihr erstes falsches Beispiel im eigenen Repo.
mkdir -p "$MA/tests/beispielapp"
cp "$WURZEL/tests/beispielapp/app.json" "$MA/tests/beispielapp/app.json"
pruefe "Marken: die Beispielapp steht auf dieser Fassung" 0 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
python3 - "$MA/tests/beispielapp/app.json" <<'PY_INNER'
import json, pathlib, sys
p = pathlib.Path(sys.argv[1])
d = json.loads(p.read_text(encoding="utf-8"))
d["marken"] = "0.0.1"
p.write_text(json.dumps(d, indent=2) + "\n", encoding="utf-8")
PY_INNER
pruefe "Marken: eine veraltete Fassung im Manifest ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
python3 - "$MA/tests/beispielapp/app.json" <<'PY_INNER'
import json, pathlib, sys
p = pathlib.Path(sys.argv[1])
d = json.loads(p.read_text(encoding="utf-8"))
d.pop("marken", None)
p.write_text(json.dumps(d, indent=2) + "\n", encoding="utf-8")
PY_INNER
pruefe "Marken: gar keine Fassung im Manifest ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
cp "$WURZEL/tests/beispielapp/app.json" "$MA/tests/beispielapp/app.json"

# Punkt 11: der Kundenname, irgendwo im Repo, hier in einem Skript. Er wird
# zusammengesetzt, damit diese Zeile ihn nicht selbst traegt.
mkdir -p "$MA/scripts"
printf '# fuer %s\n' "F""aktum" > "$MA/scripts/kunde.sh"
pruefe "Marken: der Kundenname in einem Skript ist rot" 1 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"
rm "$MA/scripts/kunde.sh"

pruefe "Marken: nach jeder Reparatur wieder gruen" 0 \
  python3 "$WURZEL/scripts/test/marken.py" --wurzel "$MA"

# --- marken-paket.py --------------------------------------------------------
# Der Stempel im Auslieferungsartefakt sagt, WAS zum Paket gehoert. Ein
# Stempel, der eine Datei nennt, die nicht mehr da ist -- oder eine, die
# jemand von Hand nachgebessert hat --, faellt ohne diesen Waechter erst dem
# Partner auf, der die Bibliothek spiegelt.
cp "$WURZEL/apps/dashboard-frontend/package.json" "$MA/apps/dashboard-frontend/package.json"
python3 "$WURZEL/scripts/deploy/marken-paket.py" --wurzel "$MA" \
  --stempel "$MA/packages/marken/marken.json" >/dev/null
pruefe "Marken-Paket: ein frisch gestempelter Baum traegt es" 0 \
  python3 "$WURZEL/scripts/deploy/marken-paket.py" --pruefen "$MA"
printf '\n/* von Hand */\n' >> "$MA/packages/marken/src/marken.css"
pruefe "Marken-Paket: eine von Hand verstellte Datei ist rot" 1 \
  python3 "$WURZEL/scripts/deploy/marken-paket.py" --pruefen "$MA"
cp "$TMP/marken.css.echt" "$MA_CSS"
rm -f "$MA/packages/marken/src/muster/Datenliste.tsx"
pruefe "Marken-Paket: eine fehlende Datei aus muster/ ist rot" 1 \
  python3 "$WURZEL/scripts/deploy/marken-paket.py" --pruefen "$MA"
rm -f "$MA/packages/marken/marken.json"
pruefe "Marken-Paket: ein Baum ohne Stempel ist rot" 1 \
  python3 "$WURZEL/scripts/deploy/marken-paket.py" --pruefen "$MA"
rm -rf "$MA"

# --- check-design-system.js: die Tailwind-4-Schreibweise --------------------
# Der Fund vom 29.08.2026 (J31): `w-[--sidebar-breite]` erzeugt unter
# Tailwind 4 `width: --sidebar-breite`, und das verwirft der Browser wortlos.
# Nichts wird davon rot -- die Klasse ist da, die Regel ist da, nur ihr Inhalt
# ist kein Wert. Der Waechter muss deshalb DREI Dinge auseinanderhalten: die
# alte Kurzform (rot), die richtige Schreibweise (gruen) und das SETZEN einer
# Variablen `[--name:wert]`, das es in Tailwind 4 unveraendert gibt (gruen).
DS="$TMP/ds"
mkdir -p "$DS/apps/dashboard-frontend/src" "$DS/packages/marken/src"
cp "$WURZEL/apps/dashboard-frontend/src/index.css" "$DS/apps/dashboard-frontend/src/index.css"
cp "$WURZEL/apps/dashboard-frontend/index.html" "$DS/apps/dashboard-frontend/index.html"
cp "$WURZEL/packages/marken/src/theme.css" "$DS/packages/marken/src/theme.css"
cp "$WURZEL/packages/marken/src/marken.css" "$DS/packages/marken/src/marken.css"
cat > "$DS/packages/marken/src/leiste.tsx" <<'BEISPIEL'
export function Leiste() {
  return <div className="p-3 [--breite:16rem] w-(--breite) min-h-(--hoehe)" />;
}
BEISPIEL
pruefe "Designsystem: runde Klammern und ein gesetzter Wert sind gruen" 0 \
  node "$WURZEL/scripts/test/check-design-system.js" --wurzel "$DS"

cat > "$DS/packages/marken/src/leiste.tsx" <<'BEISPIEL'
export function Leiste() {
  return <div className="p-3 [--breite:16rem] w-[--breite]" />;
}
BEISPIEL
pruefe "Designsystem: w-[--var] in der Bibliothek ist rot" 1 \
  node "$WURZEL/scripts/test/check-design-system.js" --wurzel "$DS"
rm "$DS/packages/marken/src/leiste.tsx"

# Dieselbe Regel gilt in der Shell -- die Ursache ist dort dieselbe: ein
# Schnipsel aus einer Vorlage, die fuer Tailwind 3 geschrieben wurde.
cat > "$DS/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
export function Seite() {
  return <div className="h-[--zellgroesse]" />;
}
BEISPIEL
pruefe "Designsystem: h-[--var] in der Shell ist rot" 1 \
  node "$WURZEL/scripts/test/check-design-system.js" --wurzel "$DS"

# Und AUCH im Kommentar ist sie rot. Das sieht nach Uebereifer aus und ist
# der zweite Teil des Fundes: beide Wurzeln sind Tailwind-Quellen, und der
# Scanner liest Text, kein JavaScript. Am gebauten CSS des Orin gemessen --
# nach der Reparatur stand dort weiter `.w-\[--sidebar-breite\]`, und die
# einzige Stelle, die sie noch trug, war der Satz darueber, dass man sie nicht
# benutzen soll.
cat > "$DS/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
// Frueher stand hier `h-[--zellgroesse]`; Tailwind 4 kennt das nicht mehr.
export function Seite() {
  return <div className="h-(--zellgroesse)" />;
}
BEISPIEL
pruefe "Designsystem: die Kurzform im Zeilenkommentar ist rot" 1 \
  node "$WURZEL/scripts/test/check-design-system.js" --wurzel "$DS"

cat > "$DS/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
/* Auch im Block: w-[--breite] erzeugt eine tote Regel im Bau. */
export function Seite() {
  return <div className="h-(--zellgroesse)" />;
}
BEISPIEL
pruefe "Designsystem: die Kurzform im Blockkommentar ist rot" 1 \
  node "$WURZEL/scripts/test/check-design-system.js" --wurzel "$DS"

# Umschrieben darf man es: nur die Zeichenkette findet der Scanner.
cat > "$DS/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
// Eckige Klammern um den Variablennamen kennt Tailwind 4 nicht mehr.
export function Seite() {
  return <div className="h-(--zellgroesse)" />;
}
BEISPIEL
pruefe "Designsystem: umschrieben ist gruen" 0 \
  node "$WURZEL/scripts/test/check-design-system.js" --wurzel "$DS"
rm -rf "$DS"

# --- css-ballast.py (M5) ------------------------------------------------------
# Eine Klasse ohne Verbraucher, ein Token ohne Verweis, eine Keyframe ohne
# `animation` und die Kopie einer Tailwind-Utility muessen je rot werden; ein
# Wort, das nur als Zeichenkette vorkommt (`variant="card"`), haelt keine
# Klasse am Leben, eine dynamisch gebaute (`status-${art}`) schon.
CB="$TMP/ballast"
mkdir -p "$CB/apps/dashboard-frontend/src" "$CB/packages/marken/src"
cat > "$CB/apps/dashboard-frontend/src/index.css" <<'BEISPIEL'
@layer components {
  .gebraucht { color: red; }
  .dynamisch-eins { color: red; }
}
BEISPIEL
cat > "$CB/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
export const Seite = (art: string) => <div className={`gebraucht dynamisch-${art}`} />;
BEISPIEL
pruefe "Ballast: nur genutzte Klassen sind gruen" 0 \
  python3 "$WURZEL/scripts/test/css-ballast.py" --wurzel "$CB"

echo '  .tot { color: red; }' >> "$CB/apps/dashboard-frontend/src/index.css"
pruefe "Ballast: eine Klasse ohne Verbraucher ist rot" 1 \
  python3 "$WURZEL/scripts/test/css-ballast.py" --wurzel "$CB"

cat > "$CB/apps/dashboard-frontend/src/index.css" <<'BEISPIEL'
@layer components {
  .karte { color: red; }
}
BEISPIEL
cat > "$CB/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
export const Seite = () => <Karte variant="karte" />;
BEISPIEL
pruefe "Ballast: ein Wort in Anfuehrungszeichen haelt keine Klasse am Leben" 1 \
  python3 "$WURZEL/scripts/test/css-ballast.py" --wurzel "$CB"

cat > "$CB/apps/dashboard-frontend/src/index.css" <<'BEISPIEL'
:root { --tot: 1px; }
BEISPIEL
pruefe "Ballast: ein Token ohne Verweis ist rot" 1 \
  python3 "$WURZEL/scripts/test/css-ballast.py" --wurzel "$CB"

cat > "$CB/apps/dashboard-frontend/src/index.css" <<'BEISPIEL'
@keyframes tot { from { opacity: 0; } to { opacity: 1; } }
BEISPIEL
pruefe "Ballast: eine Keyframe ohne Verwender ist rot" 1 \
  python3 "$WURZEL/scripts/test/css-ballast.py" --wurzel "$CB"

# --- handbuch-wege.py (M5) ----------------------------------------------------
# Ein Weg in die Verwaltung muss einen ihrer Bereiche nennen, ein Weg in die
# Einstellungen einen der vier persoenlichen Abschnitte; ein `>` als Trenner
# ist ein alter Weg, und ein Bereich, den das Handbuch nie nennt, ist rot.
HW="$TMP/handbuch-wege"
mkdir -p "$HW/docs/ops" "$HW/scripts/test"
cat > "$HW/scripts/test/ansichten.mjs" <<'BEISPIEL'
export const VERWALTUNG = [
  ['Verwaltung · Personen', 'a', '/a', 'x'],
  ['Verwaltung · Daten', 'b', '/b', 'x'],
];
BEISPIEL
cat > "$HW/docs/ops/ADMIN_HANDBUCH.md" <<'BEISPIEL'
Ohne lokale KI: **Verwaltung → KI-Zugang**.

Unter **Verwaltung → Personen** und **Verwaltung → Daten → Sicherung**
steht es; das Passwort unter **Einstellungen →
Passwort**.
BEISPIEL
pruefe "Handbuch-Wege: gueltige Wege sind gruen" 0 \
  python3 "$WURZEL/scripts/test/handbuch-wege.py" --wurzel "$HW"

echo 'Siehe **Einstellungen → Daten → Sicherung**.' >> "$HW/docs/ops/ADMIN_HANDBUCH.md"
pruefe "Handbuch-Wege: ein alter Weg unter Einstellungen ist rot" 1 \
  python3 "$WURZEL/scripts/test/handbuch-wege.py" --wurzel "$HW"

cat > "$HW/docs/ops/ADMIN_HANDBUCH.md" <<'BEISPIEL'
Ohne lokale KI: **Verwaltung → KI-Zugang**.

**Verwaltung → Personen**, **Verwaltung → Daten** und **Verwaltung → Lizenz**.
BEISPIEL
pruefe "Handbuch-Wege: ein unbekannter Bereich ist rot" 1 \
  python3 "$WURZEL/scripts/test/handbuch-wege.py" --wurzel "$HW"

cat > "$HW/docs/ops/ADMIN_HANDBUCH.md" <<'BEISPIEL'
Ohne lokale KI: **Verwaltung → KI-Zugang**.

**Verwaltung → Personen**, **Verwaltung → Daten → Zurückholen**.
BEISPIEL
pruefe "Handbuch-Wege: ein unbekannter Abschnitt ist rot" 1 \
  python3 "$WURZEL/scripts/test/handbuch-wege.py" --wurzel "$HW"

cat > "$HW/docs/ops/ADMIN_HANDBUCH.md" <<'BEISPIEL'
Ohne lokale KI: **Verwaltung → KI-Zugang**.

**Verwaltung > Personen** und **Verwaltung → Daten**.
BEISPIEL
pruefe "Handbuch-Wege: ein Spitzklammer-Trenner ist rot" 1 \
  python3 "$WURZEL/scripts/test/handbuch-wege.py" --wurzel "$HW"

cat > "$HW/docs/ops/ADMIN_HANDBUCH.md" <<'BEISPIEL'
Ohne lokale KI: **Verwaltung → KI-Zugang**.

**Verwaltung → Personen**.
BEISPIEL
pruefe "Handbuch-Wege: ein nie genannter Bereich ist rot" 1 \
  python3 "$WURZEL/scripts/test/handbuch-wege.py" --wurzel "$HW"

cat > "$CB/apps/dashboard-frontend/src/index.css" <<'BEISPIEL'
@layer components {
  .flex { display: flex; }
}
BEISPIEL
cat > "$CB/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
export const Seite = () => <div className="flex" />;
BEISPIEL
pruefe "Ballast: die Kopie einer Tailwind-Utility ist rot" 1 \
  python3 "$WURZEL/scripts/test/css-ballast.py" --wurzel "$CB"

# Tailwind schreibt eine Keyframe als `animate-[name_1s_...]`: der Unterstrich
# trennt Name und Dauer und darf nicht als Teil des Namens zaehlen (die
# Maskottchen-Keyframes waren beim ersten Entwurf des Waechters kurz weg).
cat > "$CB/apps/dashboard-frontend/src/index.css" <<'BEISPIEL'
@keyframes wippen { from { opacity: 0; } to { opacity: 1; } }
BEISPIEL
cat > "$CB/apps/dashboard-frontend/src/Seite.tsx" <<'BEISPIEL'
export const Seite = () => <div className="animate-[wippen_1s_ease_infinite]" />;
BEISPIEL
pruefe "Ballast: animate-[name_...] haelt die Keyframe am Leben" 0 \
  python3 "$WURZEL/scripts/test/css-ballast.py" --wurzel "$CB"
rm -rf "$CB"

# --- dienste.py: die lokale KI bleibt ein Baustein (J66) ----------------------
# Ein KI-Dienst, der wieder beim Namen gestartet wird, faehrt auch auf einem
# Geraet hoch, das ihn abgewaehlt hat (`up <dienst>` schaltet sein Profil ein).
DI="$TMP/di"
mkdir -p "$DI"
# `git ls-files` und nicht `cp -R`: node_modules und data/ gehoeren nicht dazu.
(cd "$WURZEL" && git ls-files -co --exclude-standard arasul docker-compose.yml compose scripts config services \
  | tar cf - -T - 2>/dev/null) | tar xf - -C "$DI"
pruefe "Dienste: der Stand, wie er ist, ist gruen" 0 python3 "$WURZEL/scripts/test/dienste.py" --wurzel "$DI"
sed 's/docker compose up -d metrics-collector/docker compose up -d metrics-collector llm-service/' \
  "$WURZEL/arasul" > "$DI/arasul"
pruefe "Dienste: llm-service fest im Bootstrap ist rot" 1 python3 "$WURZEL/scripts/test/dienste.py" --wurzel "$DI"
cp "$WURZEL/arasul" "$DI/arasul"
sed 's/^PHASE1_SERVICES=.*/PHASE1_SERVICES="postgres-db llm-service"/' \
  "$WURZEL/scripts/system/ordered-startup.sh" > "$DI/scripts/system/ordered-startup.sh"
pruefe "Dienste: llm-service fest im Start nach dem Neustart ist rot" 1 python3 "$WURZEL/scripts/test/dienste.py" --wurzel "$DI"
rm -rf "$DI"

# --- lizenzen.py: kein AGPL, kein SSPL, nichts Unbekanntes (J82) --------------
LI="$TMP/li"
mkdir -p "$LI"
(cd "$WURZEL" && git ls-files -co --exclude-standard docker-compose.yml compose services 'apps/*/Dockerfile*' \
  config/lizenzen package-lock.json docs/DRITTLIZENZEN.md | tar cf - -T - 2>/dev/null) | tar xf - -C "$LI"
LIZENZEN="$WURZEL/scripts/test/lizenzen.py"
pruefe "Lizenzen: der Stand, wie er ist, ist gruen" 0 python3 "$LIZENZEN" --wurzel "$LI"

# Ein Abbild mit einem bekannten Paket und einem, das $1 heisst und unter $2 steht.
abbild_mit() {
  python3 - "$1" "$2" > "$LI/abbild.json" <<'BEISPIEL'
import json, sys
def paket(name, lizenz):
    return {'type': 'python', 'name': name, 'version': '1', 'metadata': {},
            'licenses': [{'value': lizenz, 'spdxExpression': ''}] if lizenz else []}
print(json.dumps({'artifacts': [paket('pdfplumber', 'MIT'), paket(sys.argv[1], sys.argv[2])]}))
BEISPIEL
}
abbild_mit flask BSD-3-Clause
pruefe "Lizenzen: ein Abbild mit bekannten Paketen ist gruen" 0 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild document-indexer "$LI/abbild.json"
for lizenz in 'AGPL-3.0-or-later' 'Dual Licensed - GNU AFFERO GPL 3.0 or Artifex Commercial License' 'SSPL-1.0' 'Hauslizenz' ''; do
  abbild_mit flask "$lizenz"
  pruefe "Lizenzen: '${lizenz:-keine Angabe}' im Abbild ist rot" 1 \
    python3 "$LIZENZEN" --wurzel "$LI" --abbild document-indexer "$LI/abbild.json"
done
# Jede Angabe ist typ|name|version|lizenz. Zwei Fassungen desselben Pakets, die
# zweite unter AGPL: keine darf die andere verdecken.
abbild_aus() {
  python3 - "$@" > "$LI/abbild.json" <<'BEISPIEL'
import json, sys
def paket(angabe):
    typ, name, version, lizenz = angabe.split('|')
    return {'type': typ, 'name': name, 'version': version, 'metadata': {},
            'licenses': [{'value': lizenz, 'spdxExpression': ''}] if lizenz else []}
print(json.dumps({'artifacts': [paket(a) for a in sys.argv[1:]]}))
BEISPIEL
}
abbild_aus 'python|flask|1|AGPL-3.0-only' 'python|flask|2|MIT'
pruefe "Lizenzen: AGPL in einer von zwei Fassungen ist rot" 1 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild document-indexer "$LI/abbild.json"
abbild_aus 'deb|curl|1|curl' 'deb|bash|1|GPL-3.0-or-later'
pruefe "Lizenzen: Debian-Pakete mit bekannter Lizenz sind gruen" 0 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild llm-service "$LI/abbild.json"
python3 - "$LI/abbild.json" <<'BEISPIEL'
import json, sys
d = json.load(open(sys.argv[1]))
d['artifacts'][0]['licenses'].append({'value': 'Proprietary-Hersteller', 'spdxExpression': ''})
json.dump(d, open(sys.argv[1], 'w'))
BEISPIEL
pruefe "Lizenzen: eine unfreie Datei in einem Debian-Paket ist rot" 1 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild llm-service "$LI/abbild.json"
# Ein Go-Programm nennt keine Lizenz. Ein Modul, das es nirgends gibt, darf sich
# nicht auf den Eintrag einer anderen Fassung berufen.
modul=$(python3 -c "
import json, sys
z = json.load(open(sys.argv[1] + '/config/lizenzen/zuordnung.json'))['pakete']
m = json.load(open(sys.argv[1] + '/config/lizenzen/drittlizenzen.json'))['abbilder']['traefik']['pakete']['go-module']
print(next(f'{n}|{v[0]}' for n, v in m.items() if 'go-module:' + n not in z and ' / ' not in v[0] and n != 'stdlib'))" "$LI")
abbild_aus "go-module|$modul|"
pruefe "Lizenzen: ein Go-Modul in der erhobenen Fassung ist gruen" 0 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild traefik "$LI/abbild.json"
abbild_aus "go-module|${modul%%|*}|v999.0.0|"
pruefe "Lizenzen: ein Go-Modul in einer fremden Fassung ist rot" 1 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild traefik "$LI/abbild.json"

abbild_mit fremdes-paket MIT
pruefe "Lizenzen: ein Paket, das in der Liste fehlt, ist rot" 1 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild document-indexer "$LI/abbild.json"
echo '{"artifacts": []}' > "$LI/abbild.json"
pruefe "Lizenzen: eine leere Erhebung ist rot" 1 \
  python3 "$LIZENZEN" --wurzel "$LI" --abbild document-indexer "$LI/abbild.json"
cp "$LI/package-lock.json" "$LI/lock.sicher"
python3 - "$LI" <<'BEISPIEL'
import json, sys
p = sys.argv[1] + '/package-lock.json'
d = json.load(open(p))
d['packages']['node_modules/express']['license'] = 'AGPL-3.0-only'
json.dump(d, open(p, 'w'))
z = sys.argv[1] + '/config/lizenzen/zuordnung.json'
e = json.load(open(z))
e['pakete']['npm:express'] = {'lizenz': 'MIT', 'beleg': 'Selbsttest'}
json.dump(e, open(z, 'w'))
BEISPIEL
pruefe "Lizenzen: AGPL im Lockfile ist rot, auch mit Zuordnung" 1 python3 "$LIZENZEN" --wurzel "$LI"
mv "$LI/lock.sicher" "$LI/package-lock.json"
cp "$WURZEL/config/lizenzen/zuordnung.json" "$LI/config/lizenzen/zuordnung.json"
echo 'RUN true' >> "$LI/services/llm-service/Dockerfile"
pruefe "Lizenzen: ein geaendertes Jetson-Abbild ohne neue Erhebung ist rot" 1 python3 "$LIZENZEN" --wurzel "$LI"
cp "$WURZEL/services/llm-service/Dockerfile" "$LI/services/llm-service/Dockerfile"
pruefe "Lizenzen: wieder der alte Stand ist gruen" 0 python3 "$LIZENZEN" --wurzel "$LI"

sed -i.alt 's#image: traefik:v2.11#image: minio/minio:latest#' "$LI/compose/compose.core.yaml"
pruefe "Lizenzen: ein fremdes Abbild, das niemand erhoben hat, ist rot" 1 python3 "$LIZENZEN" --wurzel "$LI"
mv "$LI/compose/compose.core.yaml.alt" "$LI/compose/compose.core.yaml"
python3 - "$LI" <<'BEISPIEL'
import json, sys
p = sys.argv[1] + '/config/lizenzen/zuordnung.json'
d = json.load(open(p)); d['befunde'] = []
json.dump(d, open(p, 'w'))
BEISPIEL
pruefe "Lizenzen: AGPL ohne offenen Befund ist rot" 1 python3 "$LIZENZEN" --wurzel "$LI"
rm -rf "$LI"

if [ "$FEHLER" = "0" ]; then
  echo "   Selbsttest der Waechter: bestanden"
else
  echo "   Selbsttest der Waechter: FEHLGESCHLAGEN"
fi
exit "$FEHLER"
