#!/bin/bash
# =============================================================================
# Die eigene Domain mit oeffentlichem Zertifikat (J71, 01.01.2027)
# =============================================================================
# Eine Zeile in der .env, geschrieben von `./arasul domain <name>`:
#   ARASUL_DOMAIN   der Name, fuer den Traefik ein Zertifikat holt
#                   (config/traefik/dynamic/domain.yml). Leer: keiner.
#
# Sie gilt nur im Zugang `oeffentlich`: der Aussteller prueft den Namen, indem er
# dieses Geraet ueber Port 443 aus dem Internet aufruft.
#
# Braucht scripts/lib/lokale-ki.sh und scripts/lib/zugang.sh. Wird mit `source`
# geladen und setzt selbst keine Shell-Optionen.
# =============================================================================

domain_name() { # [env-datei]
  _ki_env_lesen "${1:-.env}" ARASUL_DOMAIN
}

# Taugt dieser Name? Druckt den Grund, wenn nicht.
domain_pruefen() { # <name> [netzname des geraets]
  local name="$1"
  if [ "${#name}" -gt 253 ] ||
    ! grep -qE '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$' <<<"$name"; then
    echo "'${name}' ist kein Domainname (Beispiel: arasul.firma.de, Umlaute in der Form xn--…)."
    return 0
  fi
  case "$name" in
    *.local|*.localhost|*.lan|*.internal|*.intern|*.home.arpa|*.fritz.box|*.ts.net)
      echo "${name} gibt es nur in einem privaten Netz; dafuer stellt niemand ein oeffentliches Zertifikat aus."
      return 0 ;;
  esac
  # Traefik holt keines fuer einen Namen, den schon das Geraetezertifikat traegt.
  if [ "$name" = "${2:-}" ]; then echo "${name} ist schon der Netzname dieses Geraets."; fi
  return 0
}

domain_adressen() { # <name>: wohin er zeigt, je Zeile eine Adresse
  getent ahosts "$1" 2>/dev/null | awk '{ print $1 }' | sort -u || true
}

# Zeigt der Name hierher? hier | anderswo | nirgends. `anderswo` ist kein Fehler:
# mancher Anbieter leitet eine oeffentliche Adresse auf eine private um.
domain_lage() { # <name>
  local adresse da=nein
  while read -r adresse; do
    [ -n "$adresse" ] || continue
    da=ja
    if _zugang_adresse_da "$adresse"; then echo hier; return 0; fi
  done <<<"$(domain_adressen "$1")"
  if [ "$da" = ja ]; then echo anderswo; else echo nirgends; fi
}

# Antwortet Traefik fuer diesen Namen mit einem fremd ausgestellten, passenden
# Zertifikat? Das des Geraets zaehlt nicht.
domain_zertifikat_da() { # <name> <geraetezertifikat>
  local pem eigenes
  pem="$(timeout 10 openssl s_client -connect 127.0.0.1:443 -servername "$1" </dev/null 2>/dev/null | openssl x509 2>/dev/null || true)"
  [ -n "$pem" ] || return 1
  eigenes="$(openssl x509 -in "$2" -noout -fingerprint -sha256 2>/dev/null || true)"
  [ "$(openssl x509 -noout -fingerprint -sha256 <<<"$pem" 2>/dev/null)" != "$eigenes" ] || return 1
  grep -q 'does match' <<<"$(openssl x509 -noout -checkhost "$1" <<<"$pem" 2>/dev/null)"
}

# Antwortet Arasul unter diesem Namen, Oberflaeche und Backend? Gefragt wird am
# Geraet selbst; den Weg aus dem Internet hat der Aussteller geprueft. `-k`, weil
# das Zertifikat schon `domain_zertifikat_da` prueft.
domain_antwortet() { # <name>
  local weg
  for weg in / /api/health; do
    curl -skf --noproxy '*' --max-time 10 --resolve "$1:443:127.0.0.1" -o /dev/null "https://$1$weg" || return 1
  done
}
