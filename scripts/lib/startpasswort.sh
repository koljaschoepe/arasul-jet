#!/bin/bash
# =============================================================================
# Das Startpasswort: eine Regel, ein Erzeuger (J89, 02.01.2027)
# =============================================================================
# Regel und Erzeuger stehen zusammen, damit kein Skript ein Passwort zieht, das
# ein anderes ablehnt. Wird mit `source` geladen und setzt keine Shell-Optionen.
# Keine Meldung hier enthaelt das Passwort.
# =============================================================================

# Druckt den Grund und gibt 1 zurueck, wenn das Passwort nicht passt. Aufruf
# immer als Bedingung: `if ! grund="$(passwort_pruefen "$pw")"; then`. Als nackte
# Zuweisung beendet die Rueckgabe 1 das Skript unter `set -e`, bevor jemand den
# Grund ausgibt.
passwort_pruefen() { # <passwort> [mindestlaenge]
  # LC_ALL=C: sonst umfasst [A-Z] je nach Sprache des Rechners auch Kleinbuchstaben.
  local LC_ALL=C pw="$1" laenge="${2:-8}"
  if [ "${#pw}" -lt "$laenge" ]; then
    echo "Mindestens ${laenge} Zeichen erforderlich (aktuell: ${#pw})"; return 1
  fi
  case "$pw" in *[A-Z]*) ;; *) echo "Mindestens ein Grossbuchstabe (A-Z) erforderlich"; return 1 ;; esac
  case "$pw" in *[a-z]*) ;; *) echo "Mindestens ein Kleinbuchstabe (a-z) erforderlich"; return 1 ;; esac
  case "$pw" in *[0-9]*) ;; *) echo "Mindestens eine Ziffer (0-9) erforderlich"; return 1 ;; esac
  return 0
}

# Genau so viele Zeichen wie verlangt, nur Buchstaben und Ziffern. Passt eine
# Ziehung nicht zur Regel, wird neu gezogen; feste Zeichen an fester Stelle
# braucht es dafuer nicht. Bei 16 Zeichen trifft das etwa jede zwanzigste.
startpasswort_erzeugen() { # [laenge]
  local laenge="${1:-20}" roh _
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    roh="$( (openssl rand -base64 "$((laenge * 2))" 2>/dev/null \
      || head -c "$((laenge * 2))" /dev/urandom | base64) | tr -dc 'A-Za-z0-9')" || roh=''
    roh="${roh:0:$laenge}"
    if passwort_pruefen "$roh" "$laenge" >/dev/null; then
      printf '%s' "$roh"
      return 0
    fi
  done
  echo "Es liess sich kein Startpasswort erzeugen: weder openssl noch /dev/urandom liefert Zufall." >&2
  return 1
}
