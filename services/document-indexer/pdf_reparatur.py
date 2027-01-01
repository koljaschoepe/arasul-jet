"""
Ein beschaedigtes PDF wieder lesbar machen: neue Querverweise, neuer Seitenbaum.

PDFium baut verlorene Querverweise selbst nach, braucht dafuer aber den Katalog
am Ende der Datei. Bei einem abgebrochenen Download oder einer halben Kopie
fehlt genau der, und das Dokument gilt als unlesbar, obwohl fast alle Seiten da
sind. Hier werden die Objekte gesucht, die noch ganz sind, und hinter die Daten
kommen ein Seitenbaum aus den gefundenen Seiten und ein Querverweis darauf.
An den vorhandenen Bytes aendert sich nichts.
"""

import re
import struct
import zlib
from typing import Dict, Optional, Tuple

_OBJEKT = re.compile(rb'(?<![0-9])(\d{1,10})[ \t\r\n]+(\d{1,5})[ \t\r\n]+obj\b')
_SEITE = re.compile(rb'/Type\s*/Page(?![A-Za-z])')
_BUENDEL = re.compile(rb'/Type\s*/ObjStm\b')
_SCHLUESSEL = re.compile(rb'/Filter\s*/Standard\b')
_STROM = re.compile(rb'\bstream\r?\n')

# Ausgepackte Objektbuendel zusammen; darueber ist es kein Dokument mehr.
_MAX_AUSGEPACKT = 64 * 1024 * 1024


def _auspacken(roh: bytes, grenze: int) -> bytes:
    """Deflate bis zum ersten Fehler; was bis dahin kam, zaehlt."""
    entpacker = zlib.decompressobj()
    teile = []
    for i in range(0, len(roh), 4096):
        try:
            teil = entpacker.decompress(roh[i:i + 4096], max(1, grenze))
        except zlib.error:
            break
        teile.append(teil)
        grenze -= len(teil)
        if grenze <= 0 or entpacker.eof:
            break
    return b''.join(teile)


def _zahl(kopf: bytes, name: bytes) -> int:
    treffer = re.search(rb'/' + name + rb'\s+(\d+)', kopf)
    return int(treffer.group(1)) if treffer else 0


def repariere(daten: bytes) -> Optional[bytes]:
    """Die Daten mit neuem Seitenbaum und Querverweis, oder None: nichts zu retten."""
    # Ohne den verlorenen Schluesselverweis waere der Inhalt nur Rauschen.
    if b'/Encrypt' in daten or _SCHLUESSEL.search(daten):
        return None

    fundorte = list(_OBJEKT.finditer(daten))
    # Nummer -> (Art, Ort, Zusatz) wie im Querverweis: 1 = an einer Stelle der
    # Datei, 2 = im Buendel. Ein spaeterer Fund ist die neuere Fassung.
    orte: Dict[int, Tuple[int, int, int]] = {}
    seiten: Dict[int, None] = {}
    rest = _MAX_AUSGEPACKT

    def merke(nummer: int, ort: Tuple[int, int, int], kopf: bytes) -> None:
        orte[nummer] = ort
        if _SEITE.search(kopf):
            seiten.setdefault(nummer)
        else:
            seiten.pop(nummer, None)

    for i, fund in enumerate(fundorte):
        ende = fundorte[i + 1].start() if i + 1 < len(fundorte) else len(daten)
        nummer = int(fund.group(1))
        strom = _STROM.search(daten, fund.end(), ende)
        kopf = daten[fund.end():strom.start() if strom else ende]
        if not strom and b'endobj' not in kopf:
            continue  # mitten im Objekt abgeschnitten
        merke(nummer, (1, fund.start(), int(fund.group(2))), b'' if strom else kopf)

        if strom and _BUENDEL.search(kopf) and b'/FlateDecode' in kopf and rest > 0:
            inhalt = _auspacken(daten[strom.end():ende], rest)
            rest -= len(inhalt)
            erster = _zahl(kopf, b'First')
            zahlen = [int(z) for z in re.findall(rb'\d+', inhalt[:erster])]
            paare = list(zip(zahlen[::2], zahlen[1::2]))[:_zahl(kopf, b'N')]
            for platz, (innen, versatz) in enumerate(paare):
                bis = paare[platz + 1][1] if platz + 1 < len(paare) else len(inhalt)
                if erster + bis <= len(inhalt):
                    merke(innen, (2, nummer, platz), inhalt[erster + versatz:erster + bis])

    if not seiten:
        return None

    baum = max(orte) + 1
    if baum > 8_000_000:  # mehr Objekte kennt PDFium nicht
        return None
    katalog, verweis = baum + 1, baum + 2
    aus = bytearray(daten + b'\n')
    for nummer, inhalt in (
        (baum, b'<</Type/Pages/Count %d/Kids[%s]>>' % (
            len(seiten), b' '.join(b'%d 0 R' % n for n in seiten))),
        (katalog, b'<</Type/Catalog/Pages %d 0 R>>' % baum),
    ):
        orte[nummer] = (1, len(aus), 0)
        aus += b'%d 0 obj\n%s\nendobj\n' % (nummer, inhalt)
    start = len(aus)
    orte[verweis] = (1, start, 0)
    nummern = sorted(orte)
    tabelle = zlib.compress(b''.join(struct.pack('>BQI', *orte[n]) for n in nummern))
    aus += (
        b'%d 0 obj\n<</Type/XRef/Size %d/W[1 8 4]/Root %d 0 R/Index[%s]/Filter/FlateDecode/Length %d>>\nstream\n'
        % (verweis, verweis + 1, katalog, b' '.join(b'%d 1' % n for n in nummern), len(tabelle))
    )
    aus += tabelle + b'\nendstream\nendobj\nstartxref\n%d\n%%%%EOF\n' % start
    return bytes(aus)
