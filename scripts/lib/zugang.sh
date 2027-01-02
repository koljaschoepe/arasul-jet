#!/bin/bash
# =============================================================================
# Wer dieses Geraet erreicht (J69, 31.12.2026)
# =============================================================================
# Im Firmennetz steht das Geraet hinter dem Router, und jeder dort soll es
# erreichen. Ein gemieteter Server steht im Internet: dort hoeren die
# veroeffentlichten Ports nur auf der Adresse eines privaten Netzes, ohne dass
# jemand daran denken muss. Wer oeffentlich will, waehlt es ausdruecklich.
#
# VIER ZEILEN IN DER .env, geschrieben bei der ERSTINSTALLATION:
#   ARASUL_ZUGANG            firmennetz | privat | oeffentlich
#   ARASUL_BIND_ADRESSE      worauf 80, 443 und 8443 hoeren (compose.core.yaml)
#   ARASUL_PRIVATE_ADRESSE   nur wenn jemand die Adresse von Hand genannt hat; sie
#                            bleibt auch im Zugang oeffentlich gemerkt (J78)
#   ARASUL_EINGANG           standard | ipv6, Traefiks Netz (compose/eingang/, J71)
#
# EIN GERAET VON FRUEHER hat keine davon. Leer heisst: alle Adressen, wie immer.
# Keine Aktualisierung traegt hier etwas nach.
#
#   firmennetz   0.0.0.0, also IPv4. Ueber IPv6 ist ein Geraet im Buero sonst
#                unter einer weltweit gueltigen Adresse erreichbar, sobald der
#                Router eine verteilt.
#   privat       die Adresse des privaten Netzes (Tailscale, WireGuard,
#                ZeroTier oder von Hand). Gibt es noch keines: 127.0.0.1.
#                `zugang_auffrischen` zieht nach, sobald eines da ist.
#   oeffentlich  alle Adressen; ueber IPv6 nur, wenn Docker die Adresse des
#                Aufrufers dabei erhaelt (`zugang_eingang`). Nur ueber `./arasul zugang oeffentlich`, und das
#                lehnt ab, solange ein Startpasswort gilt.
#
# WARUM DIE BINDUNG UND NICHT NUR EINE FIREWALL: Docker leitet veroeffentlichte
# Ports an ufw vorbei. Was nicht gebunden ist, kann keine Regel vergessen.
#
# Braucht scripts/lib/lokale-ki.sh (Lesen und Schreiben der .env). Wird mit
# `source` geladen und setzt selbst keine Shell-Optionen. Keine Funktion hier
# gibt im Normalfall etwas anderes als 0 zurueck, wo sie in `x="$(...)"` steht
# (scripts/test/stiller-tod.py).
# =============================================================================

ZUGANG_LOKAL='127.0.0.1'
ZUGANG_ALLE_V4='0.0.0.0'

# -----------------------------------------------------------------------------
# Adressen
# -----------------------------------------------------------------------------
# `privat` ist eine Positivliste, alles Uebrige gilt als oeffentlich: ein
# vergessener Bereich schliesst dann zu viel statt zu wenig.
adresse_art() { # <adresse> -> privat | oeffentlich | keine
  local a="$1" o1 o2 o3 o4
  case "$a" in
    *:*)
      case "$(printf '%s' "$a" | tr 'A-F' 'a-f')" in
        ::1|fe8?:*|fe9?:*|fea?:*|feb?:*|fc??:*|fd??:*) echo privat ;;
        *) echo oeffentlich ;;
      esac
      return 0
      ;;
  esac
  if ! grep -qE '^[0-9]{1,3}(\.[0-9]{1,3}){3}$' <<<"$a"; then echo keine; return 0; fi
  IFS=. read -r o1 o2 o3 o4 <<<"$a"
  if [ $((10#$o1)) -gt 255 ] || [ $((10#$o2)) -gt 255 ] || [ $((10#$o3)) -gt 255 ] || [ $((10#$o4)) -gt 255 ]; then
    echo keine; return 0
  fi
  case "$o1.$o2" in
    10.*|127.*|192.168|169.254) echo privat ;;
    172.*) if [ "$o2" -ge 16 ] && [ "$o2" -le 31 ]; then echo privat; else echo oeffentlich; fi ;;
    # 100.64.0.0/10: Tailscale und das Netz mancher Anbieter hinter einem NAT.
    100.*) if [ "$o2" -ge 64 ] && [ "$o2" -le 127 ]; then echo privat; else echo oeffentlich; fi ;;
    *) echo oeffentlich ;;
  esac
}

# "<schnittstelle> <adresse>" je Zeile, ohne Loopback und ohne Dockers Bruecken.
zugang_adressen() {
  ip -o addr show scope global 2>/dev/null \
    | awk '{ split($4, a, "/"); print $2, a[1] }' \
    | grep -vE '^(lo|docker[0-9]*|docker_gwbridge|br-[0-9a-f]{12}|veth[^ ]*|virbr[0-9]*) ' || true
}

# Die Schnittstellen privater Netze. Ihre Adressen sagen nichts darueber, wo der
# Rechner steht.
_zugang_vpn_schnittstellen() {
  ip -o link show type wireguard 2>/dev/null | awk -F': ' '{ sub(/@.*/, "", $2); print $2 }' || true
  zugang_adressen | awk '$1 ~ /^(tailscale|zt|wg|wt)[^ ]*$/ { print $1 }' | sort -u
}

_zugang_vpn() { # <schnittstelle>
  grep -qxF -- "$1" <<<"$(_zugang_vpn_schnittstellen)"
}

# Ein Server bei einem Anbieter traegt oft nur eine private Adresse, und der
# Anbieter leitet eine oeffentliche darauf um. Dann verraet ihn nur sein Name.
_zugang_anbieter() {
  local wurzel="${ZUGANG_WURZEL:-}" kennung='' hersteller='' marke=''
  if [ -r "${wurzel}/run/cloud-init/cloud-id" ]; then
    kennung="$(sed -n '1p' "${wurzel}/run/cloud-init/cloud-id" 2>/dev/null | tr 'A-Z' 'a-z' || true)"
  fi
  case "$kennung" in
    ''|none|nocloud*|configdrive|ovf|vmware|maas|lxd|wsl|unknown) ;;
    *) printf '%s\n' "$kennung"; return 0 ;;
  esac
  hersteller="$(cat "${wurzel}/sys/class/dmi/id/sys_vendor" 2>/dev/null || true)"
  marke="$(cat "${wurzel}/sys/class/dmi/id/chassis_asset_tag" 2>/dev/null || true)"
  case "$hersteller" in
    *Amazon*|Google*|*Hetzner*|*DigitalOcean*|*Alibaba*|*Vultr*|*Linode*|*Akamai*|*OVH*|*Scaleway*|*UpCloud*|*Exoscale*|*netcup*|*Contabo*|*IONOS*|*STRATO*|*OpenStack*)
      printf '%s\n' "$hersteller"; return 0 ;;
  esac
  case "$marke" in
    OracleCloud*) echo "Oracle Cloud" ;;
    7783-7084-3265-9085-8269-3286-77) echo "Microsoft Azure" ;;
  esac
  return 0
}

# Ist dieser Rechner aus dem Internet erreichbar? Druckt den Grund, sonst nichts.
#   * eine oeffentliche IPv4,
#   * eine oeffentliche IPv6 ohne private IPv4 (im Buero stehen beide da),
#   * ein bekannter Anbieter.
zugang_oeffentlicher_grund() {
  local schnitt adresse v6='' privat_v4=nein vpn anbieter
  vpn="$(_zugang_vpn_schnittstellen)"
  while read -r schnitt adresse; do
    [ -n "$adresse" ] || continue
    if grep -qxF -- "$schnitt" <<<"$vpn"; then continue; fi
    case "$adresse:$(adresse_art "$adresse")" in
      *:*:oeffentlich) v6="${v6:-$adresse an $schnitt}" ;;
      *:*:*) ;;
      *:oeffentlich) printf 'oeffentliche Adresse %s an %s\n' "$adresse" "$schnitt"; return 0 ;;
      *:privat) privat_v4=ja ;;
    esac
  done <<<"$(zugang_adressen)"
  if [ -n "$v6" ] && [ "$privat_v4" = nein ]; then
    printf 'oeffentliche Adresse %s\n' "$v6"
    return 0
  fi
  anbieter="$(_zugang_anbieter)"
  if [ -n "$anbieter" ]; then printf 'Server bei einem Anbieter (%s)\n' "$anbieter"; fi
  return 0
}

_zugang_adresse_da() { # <adresse>
  grep -qE " $(printf '%s' "$1" | sed 's/\./\\./g')\$" <<<"$(zugang_adressen)"
}

# Die IPv4 des privaten Netzes, oder nichts. Eine private Adresse an einer
# gewoehnlichen Netzwerkkarte zaehlt NICHT von selbst: bei manchem Anbieter
# teilen sich fremde Kunden dieses Netz. Sie laesst sich von Hand nennen.
zugang_private_adresse() { # [von Hand genannte]
  local genannt="${1:-}" adresse schnitt
  if [ -n "$genannt" ]; then
    if _zugang_adresse_da "$genannt"; then printf '%s\n' "$genannt"; fi
    return 0
  fi
  if command -v tailscale >/dev/null 2>&1; then
    adresse="$(tailscale ip -4 2>/dev/null | sed -n '1p' || true)"
    if [ -n "$adresse" ] && _zugang_adresse_da "$adresse"; then printf '%s\n' "$adresse"; return 0; fi
  fi
  while read -r schnitt adresse; do
    case "$adresse" in ''|*:*) continue ;; esac
    [ "$(adresse_art "$adresse")" = privat ] || continue
    if _zugang_vpn "$schnitt"; then printf '%s\n' "$adresse"; return 0; fi
  done <<<"$(zugang_adressen)"
  return 0
}

# Welche von Hand genannte Adresse gilt bei `zugang privat` ohne Angabe? Die
# gemerkte. Gibt es sie hier nicht mehr, aber ein anderes privates Netz: keine,
# dann gilt das gefundene.
zugang_gemerkte_adresse() { # <gemerkte|leer>
  [ -n "$1" ] || return 0
  if _zugang_adresse_da "$1" || [ -z "$(zugang_private_adresse)" ]; then printf '%s\n' "$1"; fi
  return 0
}

# Taugt eine von Hand genannte Adresse? Druckt den Grund, wenn nicht.
zugang_adresse_pruefen() { # <adresse>
  case "$1" in *:*) echo "Bitte die IPv4-Adresse des privaten Netzes nennen, nicht ${1}."; return 0 ;; esac
  case "$(adresse_art "$1")" in
    privat) ;;
    oeffentlich) echo "${1} ist eine oeffentliche Adresse, kein privates Netz."; return 0 ;;
    *) echo "${1} ist keine IPv4-Adresse."; return 0 ;;
  esac
  if [ "$1" != "$ZUGANG_LOKAL" ] && ! _zugang_adresse_da "$1"; then
    echo "${1} gehoert zu keiner Schnittstelle dieses Rechners (ip -br addr zeigt sie)."
  fi
  return 0
}

# -----------------------------------------------------------------------------
# Die Wahl
# -----------------------------------------------------------------------------
# Bei der Erstinstallation, auf stdout `firmennetz` oder `privat`. Rueckgabe 1
# mit Begruendung auf stderr, wenn der Wunsch hier nicht geht.
# `oeffentlich` faengt als `privat` an: das Startpasswort ist noch das der
# Installation, und das steht nie im Internet.
zugang_entscheiden() { # <wunsch|leer>
  local grund
  grund="$(zugang_oeffentlicher_grund)"
  case "${1:-}" in
    '') if [ -n "$grund" ]; then echo privat; else echo firmennetz; fi ;;
    privat|oeffentlich) echo privat ;;
    firmennetz)
      if [ -n "$grund" ]; then
        {
          echo "Dieser Rechner steht im Internet (${grund}); ein Firmennetz schuetzt ihn nicht."
          echo "  Ohne --zugang installieren: Arasul ist dann nur ueber ein privates Netz erreichbar."
          echo "  Soll es oeffentlich sein: --zugang oeffentlich"
        } >&2
        return 1
      fi
      echo firmennetz
      ;;
    *) echo "Unbekannter Zugang: $1 (firmennetz, privat oder oeffentlich)" >&2; return 1 ;;
  esac
}

# Kann Traefik hier Aufrufer ueber IPv6 auseinanderhalten (J71)? Druckt `ipv6`,
# sonst `standard`. Ohne das saehe er fuer jeden von ihnen dieselbe Adresse, und
# die Drosseln der Anmeldung traefen alle zusammen.
#   * Der Rechner hat IPv6, und Docker ist ab 28: erst dort zeigen die Ports ueber
#     IPv6 auf ein eigenes Netz. `compose config` fragt, ob Compose die Datei kennt.
#   * Dockers Regeln fuer IPv6 sind nicht abgeschaltet.
#   * Der Kern holt sich seinen Weg ins Internet nicht selbst per Router
#     Advertisement: Docker schaltet die Weiterleitung ein, und dann vergaesse er
#     ihn. systemd-networkd und NetworkManager machen das selbst (accept_ra 0).
zugang_eingang() {
  local fassung karte wurzel="${ZUGANG_WURZEL:-}"
  if [ "$(rechner_ohne_ipv6)" = 1 ]; then echo standard; return 0; fi
  fassung="$(docker version --format '{{.Server.Version}}' 2>/dev/null | sed -n '1s/^\([0-9]*\)\..*/\1/p' || true)"
  if [ "${fassung:-0}" -lt 28 ] ||
    grep -qE '"ip6tables"[[:space:]]*:[[:space:]]*false' "${wurzel}/etc/docker/daemon.json" 2>/dev/null ||
    ! ARASUL_EINGANG=ipv6 docker compose config -q >/dev/null 2>&1; then
    echo standard; return 0
  fi
  karte="$(ip -6 route show default 2>/dev/null | sed -n '1s/.* dev \([^ ]*\).*/\1/p' || true)"
  if [ -n "$karte" ] && [ "$(cat "${wurzel}/proc/sys/net/ipv6/conf/${karte}/accept_ra" 2>/dev/null || true)" = 1 ] &&
    [ "$(cat "${wurzel}/proc/sys/net/ipv6/conf/${karte}/forwarding" 2>/dev/null || true)" = 0 ]; then
    echo standard; return 0
  fi
  echo ipv6
}

# Ist die einzige oeffentliche Adresse eine IPv6? Hinter dem NAT mancher Anbieter
# steht daneben eine private IPv4; ob sie jemand von aussen erreicht, weiss der
# Rechner nicht.
_zugang_nur_ipv6() {
  local schnitt adresse v6=nein
  while read -r schnitt adresse; do
    [ "$(adresse_art "$adresse")" = oeffentlich ] || continue
    case "$adresse" in *:*) v6=ja ;; *) return 1 ;; esac
  done <<<"$(zugang_adressen)"
  [ "$v6" = ja ]
}

# Worauf die Ports in dieser Lage hoeren.
zugang_bindung() { # <zugang> [private adresse von Hand]
  local adresse
  case "$1" in
    firmennetz) echo "$ZUGANG_ALLE_V4" ;;
    privat)
      adresse="$(zugang_private_adresse "${2:-}")"
      echo "${adresse:-$ZUGANG_LOKAL}"
      ;;
    # Kann Traefik Aufrufer ueber IPv6 nicht auseinanderhalten, hoert er dort
    # nicht. Steht an der Karte nur eine oeffentliche IPv6, bleibt sie: der
    # Rechner waere sonst weg.
    oeffentlich)
      if [ "$(zugang_eingang)" = standard ] && ! _zugang_nur_ipv6; then
        echo "$ZUGANG_ALLE_V4"
      else
        echo ''
      fi
      ;;
    *) echo '' ;;
  esac
}

zugang_schreiben() { # <env-datei> <zugang> <bindung> [private adresse von Hand]
  _ki_env_schreiben "$1" ARASUL_ZUGANG "$2" || return 1
  _ki_env_schreiben "$1" ARASUL_BIND_ADRESSE "$3" || return 1
  _ki_env_schreiben "$1" ARASUL_PRIVATE_ADRESSE "${4:-}" || return 1
  local eingang=standard
  if [ "$2" = oeffentlich ]; then eingang="$(zugang_eingang)"; fi
  _ki_env_schreiben "$1" ARASUL_EINGANG "$eingang"
}

# -----------------------------------------------------------------------------
# Lesen
# -----------------------------------------------------------------------------
zugang_art() { # [env-datei]
  _ki_env_lesen "${1:-.env}" ARASUL_ZUGANG
}

# Unter welcher Adresse die Oberflaeche AM GERAET antwortet. Hoert sie nur auf
# dem privaten Netz, ist `localhost` zu.
zugang_basis_url() { # [env-datei]
  local datei="${1:-.env}" adresse port
  adresse="${ARASUL_BIND_ADRESSE:-$(_ki_env_lesen "$datei" ARASUL_BIND_ADRESSE)}"
  port="$(_ki_env_lesen "$datei" HTTPS_PORT)"
  case "$adresse" in ''|"$ZUGANG_ALLE_V4"|"$ZUGANG_LOKAL") adresse=localhost ;; esac
  if [ -z "$port" ] || [ "$port" = 443 ]; then
    printf 'https://%s\n' "$adresse"
  else
    printf 'https://%s:%s\n' "$adresse" "$port"
  fi
}

# Das private Netz kann spaeter kommen, eine neue Adresse bekommen oder nach
# einem Neustart erst nach Docker da sein. Schreibt die Bindung nach und druckt
# sie, wenn sie sich geaendert hat. Verschwindet das Netz, bleibt alles stehen:
# der Port ist dann zu, und das ist die richtige Seite.
zugang_auffrischen() { # <env-datei>
  local datei="$1" jetzt neu
  [ -f "$datei" ] || return 0
  # Oeffentlich seit vor 0.15.0: den Eingang einmal nachtragen (J71).
  if [ "$(zugang_art "$datei")" = oeffentlich ] && [ -z "$(_ki_env_lesen "$datei" ARASUL_EINGANG)" ]; then
    zugang_schreiben "$datei" oeffentlich "$(zugang_bindung oeffentlich)" "$(_ki_env_lesen "$datei" ARASUL_PRIVATE_ADRESSE)"
    return
  fi
  [ "$(zugang_art "$datei")" = privat ] || return 0
  jetzt="$(_ki_env_lesen "$datei" ARASUL_BIND_ADRESSE)"
  neu="$(zugang_private_adresse "$(_ki_env_lesen "$datei" ARASUL_PRIVATE_ADRESSE)")"
  if [ -z "$neu" ]; then
    # `privat` ohne Bindung gibt es nicht: leer hiesse alle Adressen.
    [ -n "$jetzt" ] && return 0
    neu="$ZUGANG_LOKAL"
  fi
  [ "$neu" != "$jetzt" ] || return 0
  _ki_env_schreiben "$datei" ARASUL_BIND_ADRESSE "$neu" || return 1
  printf '%s\n' "$neu"
}

# -----------------------------------------------------------------------------
# Rechner ohne IPv6
# -----------------------------------------------------------------------------
# `docker-proxy` hoert auf `[::]` und startet nicht, wenn der Kern kein IPv6 hat
# (`ipv6.disable=1`). Druckt 1 oder 0.
rechner_ohne_ipv6() {
  if [ -e "${ZUGANG_WURZEL:-}/proc/net/if_inet6" ]; then echo 0; else echo 1; fi
}
