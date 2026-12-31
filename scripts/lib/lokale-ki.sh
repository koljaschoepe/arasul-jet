#!/bin/bash
# =============================================================================
# Lokale KI ist ein Baustein (J66, 31.12.2026)
# =============================================================================
# `llm-service` und `embedding-service` tragen in `compose/compose.ai.yaml` das
# Profil `lokale-ki`. Ob ein Geraet sie faehrt, sagt `COMPOSE_PROFILES` in der
# `.env` -- derselbe Schalter wie bei `firmenordner` und `terminal`.
#
# ZWEI ZEILEN IN DER .env, UND WARUM ES NICHT EINE IST. Geraete von vor J66
# fahren beide Dienste und nennen das Profil nicht. Eine `.env` ohne das Profil
# heisst also entweder "abgewaehlt" oder "von frueher", und die Verwechslung
# naehme einem Geraet beim naechsten Deploy seine Modelle. `ARASUL_LOKALE_KI`
# (`ja` oder `nein`) haelt fest, DASS gewaehlt wurde. Gefahren wird allein nach
# dem Profil; `lokale_ki_nachtragen` haelt beides beieinander und nimmt nie
# etwas weg.
#
# Alles, was die beiden Dienste beim Namen braucht (Bootstrap, Deploy, Start
# nach einem Neustart, Pruefskripte), fragt hier und fuehrt keine eigene Liste.
# `scripts/test/dienste.py` haelt `KI_DIENSTE` am Compose fest.
#
# Diese Datei wird mit `source` geladen und setzt selbst keine Shell-Optionen.
# =============================================================================

KI_PROFIL='lokale-ki'
KI_DIENSTE='llm-service embedding-service'

# Freie Plattengrenze in GB: mit Modellen und CUDA-Abbildern, und ohne.
PLATTE_MIN_MIT_KI=64
PLATTE_MIN_OHNE_KI=40

# Das letzte Vorkommen gewinnt, wie bei Compose; Anfuehrungszeichen, Kommentar
# am Zeilenende und Leerzeichen fallen weg.
_ki_env_lesen() { # <datei> <schluessel>
  local wert=''
  if [ -f "$1" ]; then
    wert="$(sed -n "s/^$2=//p" "$1" | sed -n '$p')"
  fi
  wert="${wert%% #*}"
  printf '%s' "$wert" | tr -d " \"'\t\r"
}

# Schreibt auch einen leeren Wert (das kann `env_setzen` nicht), aendert jede
# doppelte Zeile mit und haengt nie an eine Zeile ohne Zeilenende an.
_ki_env_schreiben() { # <datei> <schluessel> <wert>
  local datei="$1" schluessel="$2" wert="$3"
  [ -f "$datei" ] && [ -w "$datei" ] || return 1
  if grep -q "^${schluessel}=" "$datei"; then
    sed -i.bak "s|^${schluessel}=.*|${schluessel}=${wert}|" "$datei" || return 1
    rm -f "${datei}.bak"
  else
    if [ -n "$(tail -c 1 "$datei")" ]; then printf '\n' >> "$datei" || return 1; fi
    printf '%s=%s\n' "$schluessel" "$wert" >> "$datei" || return 1
  fi
}

_ki_profil_in() { # <komma-liste>
  case ",$1," in
    *",${KI_PROFIL},"*|*',*,'*) return 0 ;;
    *) return 1 ;;
  esac
}

# Faehrt dieses Geraet lokale KI? Die Umgebung schlaegt die `.env`, wie bei
# Compose selbst. Gibt es noch keine `.env` (Erstinstallation vor dem Setup),
# gilt die eben getroffene Wahl aus der Umgebung.
lokale_ki_an() { # [env-datei]
  if [ -n "${COMPOSE_PROFILES+gesetzt}" ]; then
    _ki_profil_in "$(printf '%s' "$COMPOSE_PROFILES" | tr -d ' ')"
    return
  fi
  if [ ! -f "${1:-.env}" ]; then
    [ "${ARASUL_LOKALE_KI:-}" = ja ]
    return
  fi
  _ki_profil_in "$(_ki_env_lesen "${1:-.env}" COMPOSE_PROFILES)"
}

# Die gespeicherte Wahl: `ja`, `nein` oder leer (nie gewaehlt).
lokale_ki_wahl() { # [env-datei]
  _ki_env_lesen "${1:-.env}" ARASUL_LOKALE_KI
}

# Die KI-Dienste dieses Geraets, durch Leerzeichen getrennt, oder nichts.
ki_dienste() { # [env-datei]
  if lokale_ki_an "${1:-.env}"; then printf '%s\n' "$KI_DIENSTE"; fi
}

# Aus einer Dienstliste streichen, was dieses Geraet nicht gewaehlt hat.
ohne_abgewaehlte() { # <env-datei> <dienst>...
  local datei="$1" dienst aus=''
  shift
  for dienst in "$@"; do
    case " $KI_DIENSTE " in
      *" $dienst "*) lokale_ki_an "$datei" || continue ;;
    esac
    aus="${aus:+$aus }$dienst"
  done
  printf '%s\n' "$aus"
}

# Die Wahl festhalten. Andere Profile (`firmenordner`, `terminal`) bleiben.
lokale_ki_setzen() { # <env-datei> <ja|nein>
  local datei="$1" wahl="$2" profile neu='' p
  profile="$(_ki_env_lesen "$datei" COMPOSE_PROFILES)"
  case "$wahl" in
    ja)
      if _ki_profil_in "$profile"; then neu="$profile"; else neu="${profile:+$profile,}${KI_PROFIL}"; fi
      ;;
    nein)
      local IFS=','
      for p in $profile; do
        [ -n "$p" ] && [ "$p" != "$KI_PROFIL" ] && neu="${neu:+$neu,}$p"
      done
      ;;
    *) return 2 ;;
  esac
  _ki_env_schreiben "$datei" COMPOSE_PROFILES "$neu" || return 1
  _ki_env_schreiben "$datei" ARASUL_LOKALE_KI "$wahl"
}

# Vor jedem Update, BEVOR Compose laeuft: ein Geraet ohne gespeicherte Wahl
# behaelt seine KI-Dienste. Steht `ja` da und das Profil fehlt (jemand hat
# `COMPOSE_PROFILES` neu geschrieben), kommt es zurueck. Nur `nein` ohne Profil
# bleibt ohne. Druckt einen Satz, wenn sich etwas geaendert hat; Rueckgabe 1,
# wenn die `.env` nicht zu schreiben ist -- dann darf kein Update weiterlaufen.
lokale_ki_nachtragen() { # <env-datei>
  local datei="$1" wahl
  [ -f "$datei" ] || return 0
  wahl="$(lokale_ki_wahl "$datei")"
  if _ki_profil_in "$(_ki_env_lesen "$datei" COMPOSE_PROFILES)"; then
    [ "$wahl" = ja ] && return 0
  elif [ "$wahl" = nein ]; then
    return 0
  fi
  lokale_ki_setzen "$datei" ja || return 1
  printf '%s\n' "Lokale KI: Profil ${KI_PROFIL} in die .env eingetragen, dieses Geraet behaelt seine KI-Dienste"
}

# Hat dieser Rechner eine NVIDIA-GPU? Drei Wege, weil ein Jetson seine
# eingebaute GPU nicht ueber `nvidia-smi` nennt.
gpu_vorhanden() {
  if command -v nvidia-smi >/dev/null 2>&1; then
    local name
    name="$(nvidia-smi --query-gpu=name --format=csv,noheader 2>/dev/null || true)"
    [ -n "$name" ] && return 0
  fi
  [ -f "${TEGRA_RELEASE_DATEI:-/etc/nv_tegra_release}" ] && return 0
  grep -qi 'nvidia' <<<"$(docker info 2>/dev/null || true)"
}

# Die Wahl bei einer ERSTINSTALLATION, auf stdout `ja` oder `nein`.
#   1. ein Schalter (`ja`/`nein` als Argument) gilt,
#   2. mit Tastatur wird gefragt, vorgeschlagen ist, was der Rechner kann,
#   3. ohne Tastatur: mit GPU `ja`, ohne GPU Abbruch mit dem Hinweis auf den
#      Schalter. Still weglassen hiesse, dass ein Jetson mit fehlendem Treiber
#      ohne Modelle dasteht und niemand es gesagt bekommt.
# Fragen und Hinweise gehen nach stderr.
lokale_ki_entscheiden() { # <ja|nein|leer>
  case "${1:-}" in
    ja|nein) printf '%s\n' "$1"; return 0 ;;
  esac
  local vorschlag=nein antwort
  if gpu_vorhanden; then vorschlag=ja; fi
  if [ -t 0 ]; then
    {
      echo ""
      echo "  Lokale KI: Sprachmodelle rechnen auf diesem Geraet. Das braucht eine"
      echo "  NVIDIA-Grafikkarte. Ohne lokale KI laufen Apps, Anmeldung, Freigaben,"
      echo "  Firmenordner und Sicherung genauso; es fehlen nur die Modelle am Geraet."
      if [ "$vorschlag" = ja ]; then
        printf '  Lokale KI installieren? [J/n] '
      else
        echo "  Auf diesem Rechner ist keine NVIDIA-Grafikkarte zu finden."
        printf '  Lokale KI trotzdem installieren? [j/N] '
      fi
    } >&2
    read -r antwort || antwort=''
    case "$antwort" in
      [jJyY]*) vorschlag=ja ;;
      [nN]*) vorschlag=nein ;;
    esac
    printf '%s\n' "$vorschlag"
    return 0
  fi
  if [ "$vorschlag" = ja ]; then printf '%s\n' ja; return 0; fi
  {
    echo "Auf diesem Rechner ist keine NVIDIA-Grafikkarte zu finden."
    echo "  Ohne lokale KI installieren:  ./install.sh --ohne-lokale-ki"
    echo "  Apps, Anmeldung, Freigaben und Sicherung laufen dann genauso, nur die"
    echo "  Sprachmodelle am Geraet fehlen. Ist eine Grafikkarte eingebaut, fehlt ihr"
    echo "  Treiber; ihn zuerst installieren und ./install.sh wiederholen."
  } >&2
  return 1
}
