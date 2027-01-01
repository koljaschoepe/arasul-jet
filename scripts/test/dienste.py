#!/usr/bin/env python3
"""Jeder Dienst des Compose faehrt beim Bootstrap wirklich hoch.

DER FEHLER, GEGEN DEN DIESE DATEI STEHT (28.08.2026, Werksreset am Orin fuer
Phase G1): `backup-service` war im Compose definiert, sein Image war gebaut --
und der Container war nie angelegt. Ein frisch installiertes Geraet kam ohne
Sicherung hoch: kein naechtliches Backup, kein Wiederherstellungstest, eine
Ansicht "Sicherung", die leer bleibt. Aufgefallen ist es erst, als Abnahme A6
keinen Gegenstand hatte -- und das ist der Verlust einer der drei Sachen, die
die Lizenz kauft.

Die Ursache war eine Liste, die von Hand gepflegt wird. Der Dienst stand im
Kopf von `docker-compose.yml` (Schicht 6), in `scripts/system/ordered-startup.sh`
(PHASE4) und in `scripts/test/dauerlauf-bericht.sh` (Soll-Dienste) -- nur in
`start_services()` in `arasul` nicht, also in genau der Liste, die den Bootstrap
STEUERT. Drei richtige Kopien halten eine falsche nicht auf.

WAS HIER GEPRUEFT WIRD, dreierlei:

  1. START. Jeder Dienst ohne `profiles:` faehrt beim Bootstrap hoch -- entweder
     weil `start_services()` ihn nennt, oder weil ein Dienst, der hochfaehrt,
     ihn per `depends_on` mitzieht (so kommt `docker-proxy` hoch, ohne je
     genannt zu werden). Gerechnet wird die Huelle, nicht die Liste: sonst
     waere `docker-proxy` ein falscher Alarm und `backup-service` -- den zieht
     niemand mit -- waere durchgerutscht.
  2. BAU. Jeder Dienst mit `build:` steht in `EIGENE_DIENSTE`
     (scripts/lib/fertige-images.sh), aus der `build_images()` laedt und baut.
     Fehlt er dort, baut ihn `docker compose up` spaeter unsichtbar mit; der
     Bootstrap meldet dann Minuten nichts und sieht aus wie haengend.
  3. DAUERLAUF. Die Soll-Dienste in `dauerlauf-bericht.sh` sind genau die
     Dienste ohne Profil. Was nicht in dieser Liste steht, kann sieben Tage
     lang tot sein, ohne dass der Bericht es meldet.
  4. GESUNDHEIT. Ein `healthcheck:`-Block ohne `test:` ist KEINER -- Docker
     legt die Zahlen an (Intervall, Zeitgrenze, Versuche) und prueft nichts,
     und `docker inspect` hat danach gar keinen Schluessel `Health`. Am
     22.09.2026 genau so passiert: beim Berichtigen eines Healthchecks fiel
     die `test:`-Zeile weg, der Container meldete nichts mehr, und `docker ps`
     schrieb schlicht „Up 28 seconds". Das ist die stillste Art, eine
     Ueberwachung zu verlieren -- gruen und tot sehen gleich aus.

  5. LOKALE KI (J66, 31.12.2026). Die Dienste mit `profiles: [lokale-ki]` sind
     genau `KI_DIENSTE` in `scripts/lib/lokale-ki.sh`, und KEINE Startliste
     nennt sie beim Namen. Ein bei `docker compose up` genannter Dienst faehrt
     auch ohne sein Profil hoch: ein fester `llm-service` in `start_services()`
     macht eine Installation ohne Grafikkarte rot. Gestartet und gebaut werden
     sie ueber `ki_dienste`.

`profiles:` ist die Ausnahme und bleibt eine: `cloudflared` faehrt nur mit
`--profile tunnel` und soll beim Bootstrap gerade NICHT hochkommen.

Aufruf: python3 scripts/test/dienste.py [--wurzel PFAD]
Rueckgabe 0, wenn jeder Dienst gebaut, gestartet und ueberwacht wird.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path


def compose_lesen(datei: Path) -> dict[str, dict]:
    """Dienste einer Compose-Datei: Name -> {build, profil, depends_on}.

    Ein Parser fuer genau die Form, die diese Dateien haben (Dienste auf zwei,
    ihre Schluessel auf vier Leerzeichen), und kein YAML-Modul: die
    Waechter-Reihe der CI laeuft ohne `pip install`, und ein Waechter, der an
    einer fehlenden Abhaengigkeit scheitert, ist keiner.
    """
    dienste: dict[str, dict] = {}
    in_services = False
    name: str | None = None
    schluessel: str | None = None
    for zeile in datei.read_text(encoding="utf-8").splitlines():
        if not zeile.strip() or zeile.lstrip().startswith("#"):
            continue
        if re.match(r"^\S", zeile):
            in_services = zeile.startswith("services:")
            name = schluessel = None
            continue
        if not in_services:
            continue
        einzug = len(zeile) - len(zeile.lstrip())
        if einzug == 2 and zeile.rstrip().endswith(":"):
            name = zeile.strip().rstrip(":")
            schluessel = None
            dienste.setdefault(
                name,
                {
                    "build": False,
                    "profil": False,
                    "profile": "",
                    "healthcheck": False,
                    "healthcheck_test": False,
                    "depends_on": set(),
                },
            )
        elif einzug == 4 and name:
            schluessel = zeile.strip().split(":", 1)[0]
            if schluessel == "build":
                dienste[name]["build"] = True
            elif schluessel == "profiles":
                dienste[name]["profil"] = True
                dienste[name]["profile"] = zeile.split(":", 1)[1]
            elif schluessel == "healthcheck":
                dienste[name]["healthcheck"] = True
        elif einzug == 6 and name and schluessel == "healthcheck":
            if zeile.strip().startswith("test:"):
                dienste[name]["healthcheck_test"] = True
        elif einzug >= 6 and name and schluessel == "depends_on":
            # Beide Formen: `- postgres-db` und `postgres-db:` mit `condition:`.
            eintrag = zeile.strip()
            if eintrag.startswith("- "):
                dienste[name]["depends_on"].add(eintrag[2:].strip())
            elif einzug == 6 and eintrag.endswith(":"):
                dienste[name]["depends_on"].add(eintrag.rstrip(":"))
    return dienste


def compose(wurzel: Path) -> dict[str, dict]:
    """Alle Compose-Dateien zusammengelegt, wie `include` sie zusammenlegt."""
    gesamt: dict[str, dict] = {}
    for datei in sorted((wurzel / "compose").glob("compose.*.yaml")):
        for name, stand in compose_lesen(datei).items():
            if name in gesamt:
                # `compose.secrets.yaml` ergaenzt bestehende Dienste; sie
                # ueberschreibt nichts, also wird nur dazugelegt.
                gesamt[name]["build"] |= stand["build"]
                gesamt[name]["profil"] |= stand["profil"]
                gesamt[name]["profile"] += stand["profile"]
                gesamt[name]["healthcheck"] |= stand["healthcheck"]
                gesamt[name]["healthcheck_test"] |= stand["healthcheck_test"]
                gesamt[name]["depends_on"] |= stand["depends_on"]
            else:
                gesamt[name] = stand
    if not gesamt:
        raise SystemExit("compose/: keine Dienste gefunden")
    return gesamt


def block(quelle: str, funktion: str) -> str:
    """Der Rumpf einer Shell-Funktion, von `name() {` bis zur Zeile `}`."""
    m = re.search(rf"^{re.escape(funktion)}\(\) \{{$(.*?)^\}}$", quelle, re.S | re.M)
    if not m:
        raise SystemExit(f"arasul: Funktion {funktion}() nicht gefunden")
    return m.group(1)


def genannt(rumpf: str, muster: str) -> set[str]:
    """Alle Dienstnamen aus den Zeilen, die auf `muster` passen."""
    namen: set[str] = set()
    for zeile in rumpf.splitlines():
        zeile = zeile.split("#", 1)[0].strip()
        m = re.search(muster, zeile)
        if m:
            namen.update(w for w in m.group(1).split() if not w.startswith("-"))
    return namen


def huelle(start: set[str], dienste: dict[str, dict]) -> set[str]:
    """Was hochfaehrt: die genannten Dienste plus alles, was sie mitziehen."""
    offen = list(start)
    erreicht = set(start)
    while offen:
        for weiter in dienste.get(offen.pop(), {}).get("depends_on", ()):
            if weiter not in erreicht:
                erreicht.add(weiter)
                offen.append(weiter)
    return erreicht


def ki_pruefen(wurzel: Path, dienste: dict[str, dict], arasul: str) -> int:
    """Lokale KI: eine Liste, und keine Startliste nennt ihre Dienste fest."""
    fehler = 0
    lib = (wurzel / "scripts/lib/lokale-ki.sh").read_text(encoding="utf-8")
    m = re.search(r"^KI_DIENSTE='([^']*)'", lib, re.M)
    if not m:
        raise SystemExit("scripts/lib/lokale-ki.sh: KI_DIENSTE nicht gefunden")
    liste = set(m.group(1).split())
    im_compose = {
        n
        for n, s in dienste.items()
        if "lokale-ki" in re.findall(r"[\w-]+", s["profile"])
    }
    if liste != im_compose:
        print(
            f"KI     KI_DIENSTE ({', '.join(sorted(liste))}) und Profil lokale-ki "
            f"im Compose ({', '.join(sorted(im_compose))}) sind verschieden"
        )
        fehler += 1

    ohne_kommentar = lambda text: "\n".join(
        z.split("#", 1)[0] if z.lstrip().startswith("#") else z for z in text.splitlines()
    )
    start = ohne_kommentar(block(arasul, "start_services"))
    bau = ohne_kommentar(block(arasul, "build_images"))
    hoch = (wurzel / "scripts/system/ordered-startup.sh").read_text(encoding="utf-8")
    phasen = "\n".join(re.findall(r"^PHASE\d_SERVICES=.*$", hoch, re.M))
    for ort, text in (
        ("arasul start_services()", "\n".join(re.findall(r"docker compose up .*", start))),
        ("arasul build_images()", "\n".join(re.findall(r"docker compose build .*", bau))),
        ("ordered-startup.sh PHASE*_SERVICES", phasen),
    ):
        for name in sorted(im_compose):
            if re.search(rf"(?<![\w-]){re.escape(name)}(?![\w-])", text):
                print(f"FEST   {ort}: {name} steht beim Namen da und faehrt auch ohne lokale KI hoch")
                fehler += 1
    for ort, text in (
        ("arasul start_services()", start),
        ("arasul build_images()", bau),
        ("ordered-startup.sh", phasen),
    ):
        if "ki_dienste" not in text:
            print(f"FEHLT  {ort}: fragt nicht nach ki_dienste, lokale KI faehrt dort nie hoch")
            fehler += 1
    return fehler


def eigene_dienste(wurzel: Path) -> set[str]:
    """Was Bootstrap und Release bauen oder laden (J70)."""
    lib = (wurzel / "scripts/lib/fertige-images.sh").read_text(encoding="utf-8")
    m = re.search(r"^EIGENE_DIENSTE='([^']*)'", lib, re.M)
    if not m:
        raise SystemExit("scripts/lib/fertige-images.sh: EIGENE_DIENSTE nicht gefunden")
    return set(m.group(1).split())


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--wurzel", default=Path(__file__).resolve().parents[2], type=Path)
    args = parser.parse_args()

    dienste = compose(args.wurzel)
    soll = {n for n, s in dienste.items() if not s["profil"]}
    zu_bauen = {n for n in soll if dienste[n]["build"]}

    arasul = (args.wurzel / "arasul").read_text(encoding="utf-8")
    gestartet = genannt(block(arasul, "start_services"), r"docker compose up -d (.+)$")
    gebaut = eigene_dienste(args.wurzel)

    fehler = 0

    fehlt = sorted(soll - huelle(gestartet, dienste))
    for name in fehlt:
        print(f"FEHLT  arasul start_services(): {name} faehrt beim Bootstrap nie hoch")
        fehler += 1

    for name in sorted(zu_bauen - gebaut):
        print(f"FEHLT  EIGENE_DIENSTE: {name} hat build:, wird aber weder geladen noch gebaut")
        fehler += 1
    for name in sorted(gebaut - zu_bauen):
        print(f"ZUVIEL EIGENE_DIENSTE: {name} hat kein build: oder traegt ein Profil")
        fehler += 1
    if "EIGENE_DIENSTE" not in block(arasul, "build_images"):
        print("FEHLT  arasul build_images(): nimmt EIGENE_DIENSTE nicht")
        fehler += 1

    bericht = (args.wurzel / "scripts/test/dauerlauf-bericht.sh").read_text(encoding="utf-8")
    m = re.search(r'^SOLL_DIENSTE="([^"]*)"', bericht, re.M)
    if not m:
        raise SystemExit("dauerlauf-bericht.sh: SOLL_DIENSTE nicht gefunden")
    ueberwacht = set(m.group(1).split())
    for name in sorted(soll - ueberwacht):
        print(f"FEHLT  dauerlauf-bericht.sh SOLL_DIENSTE: {name}")
        fehler += 1
    for name in sorted(ueberwacht - soll):
        print(f"ZUVIEL dauerlauf-bericht.sh SOLL_DIENSTE: {name} gibt es im Compose nicht")
        fehler += 1

    # Ein Healthcheck-Block ohne `test:` prueft nichts. Gefragt werden ALLE
    # Dienste, auch die mit Profil: gerade dort faellt es niemandem auf.
    for name, stand in sorted(dienste.items()):
        if stand["healthcheck"] and not stand["healthcheck_test"]:
            print(f"LEER   {name}: healthcheck: ohne test: -- Docker prueft nichts")
            fehler += 1

    fehler += ki_pruefen(args.wurzel, dienste, arasul)

    if fehler:
        return 1
    mit_probe = sum(1 for s in dienste.values() if s["healthcheck_test"])
    print(
        f"OK  {len(soll)} Dienste ohne Profil: alle gestartet, "
        f"{len(zu_bauen)} davon gebaut, alle im Dauerlauf-Bericht; "
        f"{mit_probe} Healthchecks mit einer Probe"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
