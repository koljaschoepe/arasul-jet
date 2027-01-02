#!/bin/bash
# =============================================================================
# Kein Abbruch ohne Wort (J89, 02.01.2027)
# =============================================================================
# Unter `set -e` beendet jeder Befehl mit einer Rueckgabe ungleich 0 das Skript,
# auch einer, der selbst nichts sagt. Wer diese Datei laedt und `abbruch_melden_an`
# ruft, nennt dann den Schritt und die Stelle:
#
#   Abgebrochen im Schritt "3/6 Netzwerk" (interactive_setup.sh, Zeile 451, Rueckgabe 1).
#
# Die Zeile ergaenzt den Grund, sie ersetzt ihn nicht: wo ein Fehler zu erwarten
# ist, sagt das Skript selbst, was fehlt. Der Befehl steht bewusst nicht da, nur
# seine Stelle.
#
# Hat ein Skript eine EXIT-Falle, ruft es `abbruch_ende "$rc"` darin selbst.
# Ein aufgerufenes Skript hat seinen Schritt schon genannt: ABBRUCH_GENANNT=ja.
# =============================================================================

ABBRUCH_SCHRITT='Start'
ABBRUCH_STELLE=''
ABBRUCH_GENANNT=nein
ABBRUCH_PROTOKOLL=''

schritt() { ABBRUCH_SCHRITT="$1"; }

# `set -E` traegt die Falle in Funktionen, aber auch in `$(...)`. Dort gilt
# `set -e` nicht, und ein Befehl ohne Treffer ist kein Abbruch.
abbruch_merken() { # <zeile> <datei>
  [ "${BASH_SUBSHELL:-0}" -eq 0 ] || return 0
  ABBRUCH_STELLE="${2##*/}, Zeile $1, "
}

abbruch_ende() { # <rueckgabe>
  [ "$1" -ne 0 ] && [ "$ABBRUCH_GENANNT" != ja ] || return 0
  ABBRUCH_GENANNT=ja
  printf '\nAbgebrochen im Schritt "%s" (%sRueckgabe %s).\n' "$ABBRUCH_SCHRITT" "$ABBRUCH_STELLE" "$1" >&2
  [ -z "$ABBRUCH_PROTOKOLL" ] || printf 'Protokoll: %s\n' "$ABBRUCH_PROTOKOLL" >&2
}

abbruch_melden_an() {
  set -E
  trap 'abbruch_merken "$LINENO" "${BASH_SOURCE[0]:-$0}"' ERR
  trap 'abbruch_ende "$?"' EXIT
}
