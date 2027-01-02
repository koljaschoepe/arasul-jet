#!/bin/bash
# =============================================================================
# Ein Paket installieren, ohne den Bildschirm damit zu fuellen (J88, 02.01.2027)
# =============================================================================
# fail2ban meldet beim Einrichten Dutzende Python-Hinweise zu seinen eigenen
# Testdateien. Mitten in der Installation lesen sie sich wie Fehler von Arasul.
# Die ganze Ausgabe der Paketverwaltung steht deshalb im Protokoll
# (`ARASUL_PROTOKOLL`, gesetzt vom Bootstrap, sonst /var/log). Auf den Bildschirm
# kommt sie nur, wenn die Installation scheitert, dann mit ihrem Ende.
#
# Diese Datei wird mit `source` geladen und setzt selbst keine Shell-Optionen.
# =============================================================================

paket_installieren() { # <paket>, als root
    local ausgabe rc=0 protokoll="${ARASUL_PROTOKOLL:-/var/log/arasul-pakete.log}"
    ausgabe="$(mktemp)" || return 1
    # Auf einem frischen Server aktualisiert sich das System gerade selbst,
    # darum bis zu fuenf Minuten auf die Sperre warten.
    DEBIAN_FRONTEND=noninteractive apt-get -o DPkg::Lock::Timeout=300 update -qq >"$ausgabe" 2>&1 || true
    DEBIAN_FRONTEND=noninteractive apt-get -o DPkg::Lock::Timeout=300 install -y -qq "$1" >>"$ausgabe" 2>&1 || rc=$?
    if ! { echo "--- Paketverwaltung: $1 ---"; cat "$ausgabe"; } 2>/dev/null >>"$protokoll"; then
        protokoll=""
    fi
    if [ "$rc" -ne 0 ]; then
        tail -n 15 "$ausgabe"
    else
        echo "  $1 installiert${protokoll:+, Ausgabe der Paketverwaltung in $protokoll}"
    fi
    rm -f "$ausgabe"
    return "$rc"
}
