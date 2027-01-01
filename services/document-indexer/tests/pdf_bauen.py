"""Kleine PDFs fuer die Tests, von Hand geschrieben: kein Werkzeug noetig."""

import zlib


def zusammensetzen(objekte, info=None) -> bytes:
    """Objekte (ab Nummer 1, das erste ist der Katalog) zu einer Datei mit Querverweis."""
    aus = bytearray(b'%PDF-1.7\n')
    orte = []
    for nummer, inhalt in enumerate(objekte, 1):
        orte.append(len(aus))
        aus += b'%d 0 obj\n%s\nendobj\n' % (nummer, inhalt)
    start = len(aus)
    aus += b'xref\n0 %d\n0000000000 65535 f \n' % (len(orte) + 1)
    aus += b''.join(b'%010d 00000 n \n' % o for o in orte)
    aus += b'trailer\n<</Size %d/Root 1 0 R%s>>\nstartxref\n%d\n%%%%EOF\n' % (
        len(orte) + 1, b'/Info %d 0 R' % info if info else b'', start)
    return bytes(aus)


def strom(inhalt: bytes, kopf: bytes = b'') -> bytes:
    return b'<<%s/Length %d>>\nstream\n%s\nendstream' % (kopf, len(inhalt), inhalt)


def pdf_mit_text(*seiten, kopf=b'', weitere=(), info=None) -> bytes:
    """Je Text eine Seite. ``kopf`` kommt in jede Seite, ``weitere`` sind Objekte ab Nummer 4 + 2 n."""
    n = len(seiten)
    objekte = [
        b'<</Type/Catalog/Pages 2 0 R>>',
        b'<</Type/Pages/Count %d/Kids[%s]>>' % (n, b' '.join(b'%d 0 R' % (4 + 2 * i) for i in range(n))),
        b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
    ]
    for i, text in enumerate(seiten):
        zeilen = b' T* '.join(b'(%s) Tj' % z.encode('cp1252') for z in text.split('\n'))
        objekte.append(b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F 3 0 R>>>>'
                       b'/Contents %d 0 R%s>>' % (5 + 2 * i, kopf))
        objekte.append(strom(b'BT /F 11 Tf 14 TL 72 770 Td %s ET' % zeilen))
    return zusammensetzen(objekte + list(weitere), info)


def leere_seite(breite: int, hoehe: int) -> bytes:
    return zusammensetzen([
        b'<</Type/Catalog/Pages 2 0 R>>',
        b'<</Type/Pages/Count 1/Kids[3 0 R]>>',
        b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 %d %d]>>' % (breite, hoehe),
    ])


def pdf_mit_bild(breite: int, hoehe: int, mal: int = 1) -> bytes:
    """Eine A4-Seite mit einem weissen Graustufenbild, ``mal`` Mal gezeichnet."""
    bild = zlib.compress(b'\xff' * (breite * hoehe), 1)
    return zusammensetzen([
        b'<</Type/Catalog/Pages 2 0 R>>',
        b'<</Type/Pages/Count 1/Kids[3 0 R]>>',
        b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</B 4 0 R>>>>/Contents 5 0 R>>',
        strom(bild, b'/Type/XObject/Subtype/Image/Width %d/Height %d/ColorSpace/DeviceGray'
                    b'/BitsPerComponent 8/Filter/FlateDecode' % (breite, hoehe)),
        strom(b'q 595 0 0 842 0 0 cm /B Do Q ' * mal),
    ])
