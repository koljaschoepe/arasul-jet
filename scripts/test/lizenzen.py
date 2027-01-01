#!/usr/bin/env python3
"""Lizenzen aller mitgelieferten Pakete und Abbilder (J82, 01.01.2027).

Warum es diesen Waechter gibt
-----------------------------
Ein Kaeufer mit Rechtsabteilung fragt nach der Lizenzliste. Sie liegt in
`config/lizenzen/drittlizenzen.json`, lesbar als `docs/DRITTLIZENZEN.md`, und
stimmt nur, solange jemand sie an den Abbildern misst. Ein Paket unter AGPL
kommt sonst als Abhaengigkeit einer Abhaengigkeit herein, und nichts wird rot.

Drei Aufrufe
------------
--abbild NAME SYFT.json     Die CI nach jedem Bau: jedes Paket des Abbilds steht
                            in der Liste und hat eine erlaubte Lizenz. ROT bei
                            AGPL, SSPL und Verwandten, bei unbekannter Lizenz
                            und bei einem Paket, das in der Liste fehlt.
--wurzel .                  Ohne Docker, im Job Guards: dieselbe Regel ueber die
                            ganze Liste, jedes Abbild aus Compose und
                            Dockerfiles ist erhoben, das Lockfile ist gedeckt,
                            die lesbare Fassung ist aktuell.
--erheben NAME SYFT.json …  Nimmt Abbilder in die Liste auf und schreibt beide
                            Dateien neu. Fragt fuer Go und Rust deps.dev.

Die Paketliste eines Abbilds schreibt syft (`scripts/test/lizenzen-abbild.sh`).

`zuordnung.json` ist von Hand gepflegt. Sie nennt, was ein Paket selbst nicht
(lesbar) sagt, mit Beleg, und Programme, die syft nicht findet. Unter `befunde`
steht, was unter einer abgelehnten Lizenz steht und noch im Geraet ist. Ein
Befund macht nicht rot, aber jeder Lauf nennt ihn als Warnung, und er steht
oben in der lesbaren Liste. Ein neuer Befund ist eine Entscheidung des
Inhabers, kein Mittel, um die CI gruen zu bekommen.

Versionen stehen zur Auskunft da und werden nicht verglichen: Debian und Alpine
heben sie zwischen zwei Erhebungen.
"""

import argparse
import concurrent.futures
import hashlib
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request

LISTE = 'config/lizenzen/drittlizenzen.json'
ZUORDNUNG = 'config/lizenzen/zuordnung.json'
LESBAR = 'docs/DRITTLIZENZEN.md'
NPM = 'npm (Lockfile)'

VERBOTEN = re.compile(
    r'AGPL|AFFERO|SSPL|Server.Side.Public|BUSL|Business.Source|Commons.?Clause|'
    r'Elastic|RSAL|Redis.Source|PolyForm|Confluent|CC-BY(-\w+)?-NC', re.IGNORECASE)

# In Debians frei benannten Lizenzen: kein Name fuer eine freie.
VERDAECHTIG = re.compile(r'propriet|non.?free|non.?commercial|evaluation|eula', re.IGNORECASE)

ERLAUBT = set('''
0BSD AFL-2.0 AFL-2.1 Apache-2.0 Artistic-1.0 Artistic-1.0-Perl Artistic-2.0 Artistic-dist BSD-1-Clause
BSD-2-Clause BSD-2-Clause-Views BSD-3-Clause BSD-3-Clause-Attribution BSD-4-Clause BSD-4-Clause-UC BSL-1.0
Beerware Bitstream-Vera CFITSIO ImageMagick NCSA BlueOak-1.0.0 CC-BY-3.0 CC-BY-4.0 CC-BY-SA-3.0 CC-BY-SA-4.0 CC0-1.0 CDDL-1.0 CNRI-Python
CPL-1.0 EPL-1.0 EPL-2.0 FSFAP FSFUL FSFULLR FTL GD GFDL-1.2-only GFDL-1.2-or-later GFDL-1.3-only
GFDL-1.3-or-later HPND HPND-sell-variant ICU IJG ISC Latex2e Libpng MIT MIT-0 MIT-CMU MPL-1.1 MPL-2.0 OFL-1.1
OLDAP-2.8 OpenSSL PSF-2.0 PostgreSQL Python-2.0 RSA-MD SSH-OpenSSH SWL Sleepycat TCL TU-Berlin-2.0 Unicode-3.0
Unicode-DFS-2016 Unlicense UPL-1.0 W3C X11 ZPL-2.1 Zlib bzip2-1.0.6 curl libtiff Kazlib
GPL-1.0-only GPL-1.0-or-later GPL-2.0-only GPL-2.0-or-later GPL-3.0-only GPL-3.0-or-later
LGPL-2.0-only LGPL-2.0-or-later LGPL-2.1-only LGPL-2.1-or-later LGPL-3.0-only LGPL-3.0-or-later
LicenseRef-Public-Domain LicenseRef-NVIDIA
'''.split())

# Schreibweisen in Paketdaten, die genau eine Lizenz meinen.
GLEICH = {k.lower(): v for k, v in {
    'Apache 2.0': 'Apache-2.0', 'Apache': 'Apache-2.0', 'Apache2': 'Apache-2.0', 'Apache License 2.0': 'Apache-2.0',
    'Apache License v2.0': 'Apache-2.0', 'Apache License, Version 2.0': 'Apache-2.0',
    'Apache 2.0 License': 'Apache-2.0', 'Apache Software License': 'Apache-2.0',
    'MIT License': 'MIT', 'MIT/X': 'MIT', 'Expat': 'MIT', 'Expat (MIT/X11)': 'MIT', 'MIT/X11': 'MIT',
    'BSD 3-Clause License': 'BSD-3-Clause', '3-Clause BSD License': 'BSD-3-Clause', 'BSD-3': 'BSD-3-Clause',
    'BSD-2': 'BSD-2-Clause', 'PSFL': 'PSF-2.0', 'LGPL v3': 'LGPL-3.0-only', 'LGPLv3': 'LGPL-3.0-only',
    'public-domain': 'LicenseRef-Public-Domain', 'Public-Domain': 'LicenseRef-Public-Domain',
    'BSD or Apache License, Version 2.0': 'BSD-3-Clause OR Apache-2.0',
}.items()}


def lies(pfad):
    return json.loads(pfad.read_text(encoding='utf-8'))


def erlaubt(ausdruck):
    """None, wenn erlaubt; sonst 'abgelehnt' oder 'unbekannt'. OR genuegt eine Seite."""
    teile = re.findall(r'\(|\)|[^\s()]+', re.sub(r'\s+WITH\s+[\w.-]+', '', ausdruck))
    bau = []
    for t in teile:
        if t in '()':
            bau.append(t)
        elif t in ('AND', 'OR'):
            bau.append(t.lower())
        else:
            bau.append(str(t in ERLAUBT and not VERBOTEN.search(t)))
    try:
        if bau and eval(' '.join(bau), {'__builtins__': {}}):  # noqa: S307 - nur True, False, and, or, Klammern
            return None
    except (SyntaxError, TypeError):
        pass
    return 'abgelehnt' if VERBOTEN.search(ausdruck) else 'unbekannt'


class Zuordnung:
    def __init__(self, daten):
        self.daten = daten
        self.genau = daten['pakete']
        self.muster = [(re.compile(m['muster']), m['lizenz']) for m in daten['muster']]

    def lizenz(self, typ, name):
        """Was von Hand eingetragen ist, oder None."""
        eintrag = self.genau.get(f'{typ}:{name}')
        if eintrag:
            return eintrag['lizenz']
        for muster, lizenz in self.muster:
            if muster.fullmatch(f'{typ}:{name}'):
                return lizenz
        return None


def aus_syft(artefakt, zuordnung):
    """(Lizenz, Urteil) eines Pakets; die Lizenz ist '' , wenn keine feststeht."""
    typ, name = artefakt['type'], artefakt['name']
    roh = [n.get('spdxExpression') or n['value'] for n in artefakt['licenses']]
    # `sha256:` steht fuer einen Lizenztext, den syft nicht erkennt. Bei Debian ist
    # das die uebliche Prosa neben den Kurznamen, sonst fehlt damit eine Angabe.
    text = any(n.startswith('sha256:') for n in roh)
    roh = [GLEICH.get(n.lower(), n) for n in roh if not n.startswith('sha256:') and n.upper() != 'UNKNOWN']
    # Was das Paket selbst als AGPL oder SSPL nennt, hebt keine Zuordnung auf.
    abgelehnt = [n for n in roh if VERBOTEN.search(n) and erlaubt(n)]
    if abgelehnt:
        return ', '.join(sorted(set(roh))), 'abgelehnt'
    eigene = zuordnung.lizenz(typ, name)
    if typ == 'deb' and not roh and not eigene:
        # Viele alte Pakete haben nur Fliesstext in debian/copyright; die Lizenz
        # steht dann je Quellpaket in der Zuordnung.
        eigene = zuordnung.lizenz('deb-quelle', artefakt['metadata'].get('source') or name)
    if eigene:
        return eigene, erlaubt(eigene)
    if not roh or (text and typ != 'deb'):
        return '', 'unbekannt'
    if typ == 'deb':
        # Die Angaben je Datei aus debian/copyright, auch die frei benannten.
        aufzaehlung = ', '.join(sorted({n.replace(',', '') for n in roh}, key=str.lower))
        return aufzaehlung, urteil_fuer(typ, aufzaehlung)
    ausdruck = ' AND '.join(f'({n})' if ' OR ' in n and len(roh) > 1 else n for n in sorted(set(roh)))
    return ausdruck, erlaubt(ausdruck)


def nimm_auf(ziel, typ, name, version, lizenz, urteil):
    """Traegt ein Paket ein. Steht es in einer zweiten Fassung schon da, gelten beide."""
    alt = ziel.get(name)
    if alt:
        version = ' / '.join(sorted({*alt[0].split(' / '), version}))
        if typ == 'deb':
            lizenz = ', '.join(sorted({*alt[1].split(', '), *lizenz.split(', ')} - {''}, key=str.lower))
        elif lizenz != alt[1]:
            teile = [[f'({n})'] if ' OR ' in n else n.split(' AND ') for n in (alt[1], lizenz) if n]
            lizenz = ' AND '.join(sorted({t for teil in teile for t in teil}))
        urteil = 'abgelehnt' if 'abgelehnt' in (urteil, alt[2]) else urteil or alt[2]
    ziel[name] = [version, lizenz, urteil]


def pakete(syft, zuordnung):
    """{typ: {name: [version, lizenz, urteil]}}, ohne die eigenen Pakete."""
    aus = {}
    for a in syft['artifacts']:
        if a['name'].startswith(('arasul-', '@arasul/', '@marken/')) or a['type'] in ('github-action',):
            continue
        lizenz, urteil = aus_syft(a, zuordnung)
        # `.postgresql-rundeps`: ein Merkposten von apk, kein Paket.
        if a['type'] == 'apk' and a['name'].startswith('.'):
            continue
        nimm_auf(aus.setdefault(a['type'], {}), a['type'], a['name'], a['version'] or '', lizenz, urteil)
    return aus


def lockfile(wurzel, zuordnung):
    """Was aus dem Lockfile ausgeliefert wird: alles ausser Bau- und Testwerkzeug."""
    aus = {}
    for pfad, e in lies(wurzel / 'package-lock.json')['packages'].items():
        if 'node_modules/' not in pfad or e.get('dev') or e.get('devOptional') or e.get('link'):
            continue
        name = e.get('name') or pfad.split('node_modules/')[-1]
        angabe = [{'value': str(e['license'])}] if e.get('license') else []
        lizenz, urteil = aus_syft({'type': 'npm', 'name': name, 'licenses': angabe}, zuordnung)
        nimm_auf(aus, 'npm', name, e.get('version', ''), lizenz, urteil)
    return aus


# --- Pruefen -----------------------------------------------------------------

def melde_befunde(zuordnung):
    for b in zuordnung.daten['befunde']:
        text = f"Offener Lizenzbefund: {b['name']} ({b['lizenz']}) in {b['abbild']}: {b['lage']}"
        print(f'::warning title=Lizenz::{text}')


def pruefe_abbild(wurzel, name, syft_pfad):
    zuordnung = Zuordnung(lies(wurzel / ZUORDNUNG))
    liste = lies(wurzel / LISTE)['abbilder'].get(name)
    if liste is None:
        return [f'Abbild {name} steht nicht in {LISTE}']
    gefunden = pakete(lies(pathlib.Path(syft_pfad)), zuordnung)
    anzahl = sum(len(v) for v in gefunden.values())
    if anzahl == 0:
        return [f'{syft_pfad}: kein einziges Paket, die Erhebung ist leer']
    fehler = []
    for typ, eintraege in sorted(gefunden.items()):
        bekannt = liste['pakete'].get(typ, {})
        for paket, (version, lizenz, urteil) in sorted(eintraege.items()):
            # Go und Rust nennen im Programm keine Lizenz. In derselben Fassung gilt
            # die erhobene, eine neue Fassung wird nachgeschlagen: genau dort
            # wechselt eine Lizenz.
            if urteil == 'unbekannt' and not lizenz and typ in DEPS_DEV:
                if paket in bekannt and set(version.split(' / ')) <= set(bekannt[paket][0].split(' / ')):
                    lizenz = bekannt[paket][1]
                else:
                    lizenz = alle_nachschlagen([(typ, paket, version)])[typ, paket, version]
                urteil = erlaubt(lizenz)
            if urteil:
                fehler.append(f'{typ} {paket} {version}: Lizenz {urteil} ({lizenz or "keine Angabe"})')
            elif paket not in bekannt:
                fehler.append(f'{typ} {paket} {version} ({lizenz}): fehlt in {LISTE}')
    print(f'{name}: {anzahl} Pakete geprueft')
    melde_befunde(zuordnung)
    return fehler


def urteil_fuer(typ, lizenz):
    """Wie `erlaubt`, nur ist ein Debian-Eintrag eine Aufzaehlung und kein Ausdruck.

    Debian und Ubuntu benennen Lizenzen je Paket auch selbst („BSD-3-clause-KTH“).
    Solche Namen stehen in der Liste; eine bekannte Lizenz muss daneben stehen,
    und keiner darf nach einer unfreien klingen.
    """
    if typ != 'deb':
        return erlaubt(lizenz)
    urteile = [erlaubt(t) for t in lizenz.split(', ')]
    if 'abgelehnt' in urteile:
        return 'abgelehnt'
    return None if None in urteile and not VERDAECHTIG.search(lizenz) else 'unbekannt'


def dockerfile_basen(text):
    vorgaben = dict(re.findall(r'^ARG\s+(\w+)=(\S+)', text, re.MULTILINE))
    bilder = re.findall(r'^FROM\s+(?:--platform=\S+\s+)?(\S+)', text, re.MULTILINE)
    stufen = set(re.findall(r'^FROM\s+.*\sAS\s+(\S+)', text, re.MULTILINE | re.IGNORECASE))
    return sorted({re.sub(r'\$\{(\w+)\}', lambda t: vorgaben.get(t.group(1), t.group(0)), b)
                   for b in bilder} - stufen)


def soll_abbilder(wurzel):
    """{Quelle: Basis-Abbilder}: fremde Abbilder aus Compose, eigene aus den Dockerfiles."""
    aus = {}
    dateien = sorted((wurzel / 'compose').rglob('*.yaml')) + [wurzel / 'docker-compose.yml']
    dateien += sorted((wurzel / 'services').glob('*/docker-compose*.yml'))
    for datei in dateien:
        for bild in re.findall(r'^\s+image:\s*[\'"]?([^\s\'"#]+)', datei.read_text(encoding='utf-8'), re.MULTILINE):
            bild = re.sub(r'\$\{\w+:-([^}]*)\}', r'\1', bild)
            if not bild.startswith('arasul-'):
                aus[bild] = [bild]
    for muster in ('apps/*/Dockerfile*', 'services/*/Dockerfile*'):
        for datei in sorted(wurzel.glob(muster)):
            if datei.parent.name != '_template':
                aus[datei.relative_to(wurzel).as_posix()] = dockerfile_basen(datei.read_text(encoding='utf-8'))
    return aus


def bauplan(wurzel, quelle):
    """Pruefsumme ueber Dockerfile und requirements.txt eines Abbilds, das die CI nicht baut."""
    datei = wurzel / quelle
    teile = [datei, datei.parent / 'requirements.txt']
    return hashlib.sha256(b''.join(t.read_bytes() for t in teile if t.exists())).hexdigest()


def pruefe_liste(wurzel):
    zuordnung = Zuordnung(lies(wurzel / ZUORDNUNG))
    liste = lies(wurzel / LISTE)
    abbilder = liste['abbilder']
    fehler = []

    for name, abbild in abbilder.items():
        for typ, eintraege in abbild['pakete'].items():
            for paket, (version, lizenz) in eintraege.items():
                urteil = urteil_fuer(typ, lizenz)
                if urteil:
                    fehler.append(f'{name}: {typ} {paket} {version}: Lizenz {urteil} ({lizenz or "keine Angabe"})')

    befunde = {(b['abbild'], b['name']): b['lizenz'] for b in zuordnung.daten['befunde']}
    for w in zuordnung.daten['werke']:
        urteil = erlaubt(w['lizenz'])
        if urteil and befunde.get((w['abbild'], w['name'])) != w['lizenz']:
            fehler.append(f"{w['abbild']}: {w['name']}: Lizenz {urteil} ({w['lizenz']})")
        if w['abbild'] not in abbilder:
            fehler.append(f"{ZUORDNUNG}: {w['name']} nennt das unbekannte Abbild {w['abbild']}")
        if not w.get('beleg'):
            fehler.append(f"{ZUORDNUNG}: {w['name']} ohne Beleg")
    for schluessel, e in zuordnung.genau.items():
        if not e.get('beleg'):
            fehler.append(f'{ZUORDNUNG}: {schluessel} ohne Beleg')

    for name in zuordnung.daten['nur_am_geraet']:
        abbild = abbilder.get(name)
        if abbild and abbild.get('stand') != bauplan(wurzel, abbild['quelle']):
            fehler.append(f'{name}: Dockerfile oder requirements.txt geaendert, am Geraet neu erheben '
                          '(die CI baut dieses Abbild nicht)')

    soll = soll_abbilder(wurzel)
    ist = {a['quelle']: a['basis'] for a in abbilder.values()}
    for quelle, basis in soll.items():
        if quelle not in ist:
            fehler.append(f'{quelle}: nicht erhoben, fehlt in {LISTE}')
        elif ist[quelle] != basis:
            fehler.append(f'{quelle}: baut auf {basis}, erhoben ist {ist[quelle]}')
    for quelle in ist:
        if quelle not in soll:
            fehler.append(f'{LISTE}: {quelle} gibt es nicht mehr')

    for paket, (version, lizenz, urteil) in lockfile(wurzel, zuordnung).items():
        if urteil:
            fehler.append(f'{NPM}: {paket} {version}: Lizenz {urteil} ({lizenz or "keine Angabe"})')
        elif paket not in liste['npm']:
            fehler.append(f'{NPM}: {paket} {version} ({lizenz}): fehlt in {LISTE}')

    lesbar = wurzel / LESBAR
    if not lesbar.exists() or lesbar.read_text(encoding='utf-8') != lesbare_fassung(liste, zuordnung.daten):
        fehler.append(f'{LESBAR} passt nicht zur Liste, neu schreiben: python3 scripts/test/lizenzen.py --erheben')

    summe = sum(len(e) for a in abbilder.values() for e in a['pakete'].values())
    print(f"{len(abbilder)} Abbilder mit {summe} Paketen, {len(liste['npm'])} Pakete im Lockfile")
    melde_befunde(zuordnung)
    return fehler


# --- Erheben -----------------------------------------------------------------

DEPS_DEV = {'go-module': 'go', 'rust-crate': 'cargo'}


def nachschlagen(modul):
    typ, name, version = modul
    adresse = 'https://api.deps.dev/v3/systems/%s/packages/%s/versions/%s' % (
        DEPS_DEV[typ], urllib.parse.quote(name, safe=''), urllib.parse.quote(version, safe=''))
    try:
        with urllib.request.urlopen(adresse, timeout=15) as antwort:
            return modul, ' AND '.join(
                f'({n})' if ' OR ' in n else n for n in sorted(json.load(antwort).get('licenses', [])))
    except OSError:
        return modul, ''


def alle_nachschlagen(module):
    """Ein Name mit zwei Fassungen („1.0 / 2.0“) wird fuer beide gefragt."""
    einzeln = sorted({(t, n, v) for t, n, vs in module for v in vs.split(' / ')})
    with concurrent.futures.ThreadPoolExecutor(12) as becken:
        geholt = dict(becken.map(nachschlagen, einzeln))
    aus = {}
    for t, n, vs in module:
        teile = [geholt[t, n, v] for v in vs.split(' / ')]
        aus[t, n, vs] = ' AND '.join(sorted({x for teil in teile for x in teil.split(' AND ')})) if all(teile) else ''
    return aus


def erhebe(wurzel, paare):
    zuordnung = Zuordnung(lies(wurzel / ZUORDNUNG))
    pfad = wurzel / LISTE
    liste = lies(pfad) if pfad.exists() else {'abbilder': {}, 'npm': {}}
    soll = soll_abbilder(wurzel)
    fehler, neu = [], {}
    for name, datei in paare:
        neu.setdefault(name, []).append(pakete(lies(pathlib.Path(datei)), zuordnung))

    offen = {(typ, p, e[0]) for laeufe in neu.values() for lauf in laeufe for typ in DEPS_DEV
             for p, e in lauf.get(typ, {}).items() if e[2] == 'unbekannt' and not e[1]}
    geholt = alle_nachschlagen(offen)

    for name, laeufe in neu.items():
        quelle = zuordnung.daten['abbilder'].get(name)
        if quelle not in soll:
            fehler.append(f'{name}: {ZUORDNUNG} nennt unter `abbilder` keine gueltige Quelle ({quelle})')
            continue
        # Zwei Laeufe desselben Abbilds sind zwei Architekturen: die Liste nennt beide.
        ganz = {}
        for lauf in laeufe:
            for typ, eintraege in lauf.items():
                for paket, (version, lizenz, urteil) in eintraege.items():
                    if not lizenz and (typ, paket, version) in geholt:
                        lizenz = geholt[typ, paket, version]
                        urteil = erlaubt(lizenz)
                    if urteil:
                        fehler.append(f'{name}: {typ} {paket} {version}: {lizenz or "keine Angabe"}')
                    nimm_auf(ganz.setdefault(typ, {}), typ, paket, version, lizenz, urteil)
        liste['abbilder'][name] = {
            'quelle': quelle, 'basis': soll[quelle],
            'pakete': {t: {p: e[:2] for p, e in sorted(ganz[t].items())} for t in sorted(ganz)},
        }
        if name in zuordnung.daten['nur_am_geraet']:
            liste['abbilder'][name]['stand'] = bauplan(wurzel, quelle)
    liste['abbilder'] = {n: a for n, a in sorted(liste['abbilder'].items()) if a['quelle'] in soll}
    liste['npm'] = {p: e[:2] for p, e in sorted(lockfile(wurzel, zuordnung).items())}
    pfad.write_text(json.dumps(liste, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (wurzel / LESBAR).write_text(lesbare_fassung(liste, zuordnung.daten), encoding='utf-8')
    return fehler


TYPEN = {'apk': 'Alpine-Pakete', 'deb': 'Debian- und Ubuntu-Pakete', 'python': 'Python', 'npm': 'npm',
         'go-module': 'Go-Module', 'rust-crate': 'Rust', 'binary': 'Programme ohne Paket'}


def lesbare_fassung(liste, hand):
    """Nach Lizenz gruppiert, ein Abschnitt je Abbild. Ohne Datum: gleiche Liste, gleicher Text."""
    def gruppen(eintraege):
        nach = {}
        for paket, (_, lizenz) in eintraege.items():
            nach.setdefault(lizenz, []).append(paket)
        return [f"- **{n}** ({len(p)}): {', '.join(sorted(p, key=str.lower))}"
                for n, p in sorted(nach.items(), key=lambda x: (-len(x[1]), x[0]))]

    z = ['# Drittlizenzen', '',
         '> Erzeugt von `scripts/test/lizenzen.py` aus `config/lizenzen/`. Nicht von Hand ändern.', '',
         'Alle Bestandteile Dritter, die mit Arasul kommen, mit ihrer Lizenz, gemessen an den',
         'Abbildern. Versionen stehen in `config/lizenzen/drittlizenzen.json`. Die CI prüft jedes',
         'gebaute Abbild gegen diese Liste und lehnt AGPL, SSPL und unbekannte Lizenzen ab.', '']
    if hand['befunde']:
        z += ['## Offene Befunde', '']
        z += [f"- **{b['name']}** ({b['lizenz']}) im Abbild `{b['abbild']}`: {b['lage']}" for b in hand['befunde']]
        z += ['']
    z += ['## Abbilder', '', '| Abbild | Quelle | Pakete | Wann dabei |', '| --- | --- | --- | --- |']
    for name, a in liste['abbilder'].items():
        z.append(f"| {name} | `{a['quelle']}` | {sum(len(e) for e in a['pakete'].values())} | "
                 f"{hand['wann'].get(name, 'Immer')} |")
    z += ['', '## Programme und Beigaben', '',
          'Was in den Abbildern liegt und kein Paket einer Paketverwaltung ist.', '',
          '| Bestandteil | Lizenz | Abbild | Beleg |', '| --- | --- | --- | --- |']
    z += [f"| {w['name']} | {w['lizenz']} | {w['abbild']} | {w['beleg']} |" for w in hand['werke']]
    z += ['', '## Oberfläche und Server (npm)', '',
          'Aus `package-lock.json`, ohne Bau- und Testwerkzeug.', '', *gruppen(liste['npm'])]
    for name, a in liste['abbilder'].items():
        z += ['', f'## Abbild {name}', '', f"Basis: {', '.join(f'`{b}`' for b in a['basis'])}"]
        for typ, eintraege in a['pakete'].items():
            z += ['', f'### {name}: {TYPEN.get(typ, typ)}', '', *gruppen(eintraege)]
    return '\n'.join(z) + '\n'


def main():
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--wurzel', type=pathlib.Path, default=pathlib.Path('.'))
    p.add_argument('--abbild', nargs=2, metavar=('NAME', 'SYFT'))
    p.add_argument('--erheben', nargs='*', metavar='NAME SYFT')
    a = p.parse_args()
    if a.erheben is not None:
        if len(a.erheben) % 2:
            p.error('--erheben braucht Paare aus NAME und SYFT.json')
        fehler = erhebe(a.wurzel, list(zip(a.erheben[::2], a.erheben[1::2])))
    elif a.abbild:
        fehler = pruefe_abbild(a.wurzel, *a.abbild)
    else:
        fehler = pruefe_liste(a.wurzel)
    for f in fehler:
        print(f'  ROT  {f}', file=sys.stderr)
    if fehler:
        print(f'\n{len(fehler)} Lizenzbefund(e). Was zu tun ist: docs/ops/AUSLIEFERUNG.md, '
              'Abschnitt „Die Lizenzliste“.', file=sys.stderr)
        return 1
    print('Lizenzen in Ordnung')
    return 0


if __name__ == '__main__':
    sys.exit(main())
