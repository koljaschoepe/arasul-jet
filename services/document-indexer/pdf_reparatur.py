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
from itertools import islice
from typing import Dict, List, Optional, Tuple

_OBJEKT = re.compile(rb'(?<![0-9])(\d{1,10})[ \t\r\n]{1,8}(\d{1,5})[ \t\r\n]{1,8}obj\b')
_SEITE = re.compile(rb'/Type\s{0,8}/Page(?![A-Za-z])')
_KNOTEN = re.compile(rb'/Type\s{0,8}/Pages\b')
_KINDER = re.compile(rb'/Kids\s{0,8}\[([^\]]*)\]')
_ELTERN = re.compile(rb'/Parent\s{1,8}(\d{1,10})\s')
_VERWEIS = re.compile(rb'(\d{1,10})\s{1,8}\d{1,5}\s{1,8}R\b')
_BUENDEL = re.compile(rb'/Type\s{0,8}/ObjStm\b')
_SCHLUESSEL = re.compile(rb'/Filter\s{0,8}/Standard\b')
_STROM = re.compile(rb'\bstream\r?\n')

# Grenzen: die Reparatur laeuft im Dienst selbst, und die Datei kann eine Falle
# sein. Darueber gilt sie als unlesbar.
_MAX_AUSGEPACKT = 64 * 1024 * 1024  # alle Objektbuendel zusammen
_MAX_OBJEKTE = 300_000
_MAX_JE_BUENDEL = 10_000  # ueblich sind 100 bis 200
_MAX_VERZEICHNIS = 32 * _MAX_JE_BUENDEL  # Bytes vor dem ersten Objekt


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
    treffer = re.search(rb'/' + name + rb'\s{1,8}(\d{1,10})', kopf)
    return int(treffer.group(1)) if treffer else 0


class _Funde:
    """Die ganzen Objekte einer Datei. Ein spaeterer Fund ist die neuere Fassung."""

    def __init__(self) -> None:
        # Nummer -> (Art, Ort, Zusatz) wie im Querverweis: 1 = an einer Stelle
        # der Datei, 2 = im Buendel.
        self.orte: Dict[int, Tuple[int, int, int]] = {}
        self.seiten: Dict[int, int] = {}  # Nummer -> Elternknoten oder 0
        self.knoten: Dict[int, List[int]] = {}  # Nummer -> Kinder

    def merke(self, nummer: int, ort: Tuple[int, int, int], kopf: bytes) -> None:
        self.orte[nummer] = ort
        self.seiten.pop(nummer, None)
        self.knoten.pop(nummer, None)
        if _SEITE.search(kopf):
            eltern = _ELTERN.search(kopf)
            self.seiten[nummer] = int(eltern.group(1)) if eltern else 0
        elif _KNOTEN.search(kopf):
            kinder = _KINDER.search(kopf)
            if kinder:
                self.knoten[nummer] = [int(n) for n in _VERWEIS.findall(kinder.group(1))]

    def seitenfolge(self) -> List[int]:
        """Die Seiten in der Reihenfolge des Seitenbaums, soweit er noch da ist.

        Eine Seite, deren Elternknoten da ist und sie nicht nennt, wurde geloescht
        und bleibt weg. Eine, deren Knoten fehlt, kommt in Dateireihenfolge dazu.
        """
        kinder = {k for liste in self.knoten.values() for k in liste}
        stapel = [n for n in self.knoten if n not in kinder][::-1]
        folge: Dict[int, None] = {}
        besucht = set()
        while stapel:
            n = stapel.pop()
            if n in self.seiten:
                folge.setdefault(n)
            elif n in self.knoten and n not in besucht:
                besucht.add(n)
                stapel.extend(reversed(self.knoten[n]))
        for n, eltern in self.seiten.items():
            if eltern not in besucht:
                folge.setdefault(n)
        return list(folge)


def _suche(daten: bytes) -> Optional[_Funde]:
    funde = _Funde()
    treffer = list(islice(_OBJEKT.finditer(daten), _MAX_OBJEKTE + 1))
    if len(treffer) > _MAX_OBJEKTE:
        return None
    rest = _MAX_AUSGEPACKT

    for i, fund in enumerate(treffer):
        ende = treffer[i + 1].start() if i + 1 < len(treffer) else len(daten)
        nummer = int(fund.group(1))
        strom = _STROM.search(daten, fund.end(), ende)
        kopf = daten[fund.end():strom.start() if strom else ende]
        if not strom and b'endobj' not in kopf:
            continue  # mitten im Objekt abgeschnitten
        funde.merke(nummer, (1, fund.start(), int(fund.group(2))), b'' if strom else kopf)
        if not (strom and rest > 0 and _BUENDEL.search(kopf) and b'/FlateDecode' in kopf):
            continue

        inhalt = _auspacken(daten[strom.end():ende], rest)
        rest -= len(inhalt)
        erster, anzahl = _zahl(kopf, b'First'), _zahl(kopf, b'N')
        if erster > _MAX_VERZEICHNIS or anzahl > _MAX_JE_BUENDEL:
            continue
        zahlen = [int(z.group()) for z in islice(re.finditer(rb'\d{1,10}', inhalt[:erster]), 2 * anzahl)]
        paare = list(zip(zahlen[::2], zahlen[1::2]))
        for platz, (innen, versatz) in enumerate(paare):
            bis = paare[platz + 1][1] if platz + 1 < len(paare) else len(inhalt) - erster
            # Die Orte steigen; was zurueckspringt, liesse sich beliebig oft lesen.
            if bis <= versatz or erster + bis > len(inhalt):
                break
            funde.merke(innen, (2, nummer, platz), inhalt[erster + versatz:erster + bis])
        if len(funde.orte) > _MAX_OBJEKTE:
            return None
    return funde


def repariere(daten: bytes) -> Optional[bytes]:
    """Die Daten mit neuem Seitenbaum und Querverweis, oder None: nichts zu retten."""
    # Ohne den verlorenen Schluesselverweis waere der Inhalt nur Rauschen.
    if b'/Encrypt' in daten or _SCHLUESSEL.search(daten):
        return None
    funde = _suche(daten)
    seiten = funde.seitenfolge() if funde else []
    if not seiten:
        return None
    orte = funde.orte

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
