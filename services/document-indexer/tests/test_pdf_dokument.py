"""PDF lesen mit PDFium: Text, Metadaten, Formulare, kaputte und verschluesselte Dateien.

Die Erwartungen sind die Ergebnisse der vorigen Bibliothek an denselben Dateien.
"""

import base64
import threading
import time
import tracemalloc
import zlib

import pytest

from metadata_extractor import extract_metadata
from pdf_bauen import pdf_mit_text, strom, zusammensetzen
from pdf_dokument import PdfDokument, PdfVerschluesselt
from pdf_reparatur import repariere

# Mit Passwort "x", AES-256, erzeugt mit qpdf.
VERSCHLUESSELT = base64.b64decode("""
JVBERi0xLjcKJb/3ov4KMSAwIG9iago8PCAvRXh0ZW5zaW9ucyA8PCAvQURCRSA8PCAvQmFzZVZlcnNpb24gLzEuNyAvRXh0
ZW5zaW9uTGV2ZWwgOCA+PiA+PiAvUGFnZXMgMiAwIFIgL1R5cGUgL0NhdGFsb2cgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL0Nv
dW50IDEgL0tpZHMgWyAzIDAgUiBdIC9UeXBlIC9QYWdlcyA+PgplbmRvYmoKMyAwIG9iago8PCAvQ29udGVudHMgNCAwIFIg
L01lZGlhQm94IFsgMCAwIDU5NSA4NDIgXSAvUGFyZW50IDIgMCBSIC9SZXNvdXJjZXMgPDwgL0ZvbnQgPDwgL0YgNSAwIFIg
Pj4gPj4gL1R5cGUgL1BhZ2UgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCA4MCAvRmlsdGVyIC9GbGF0ZURlY29kZSA+
PgpzdHJlYW0K5pgmKbVyTu/pqaYThcNnkEZa6b4VzD5IwP9X1sgWx7skTt8Z4UqNxCwjV7QFWI1vLaTUJKpA2pFDBjIg/6HK
vJ9WP+fjQUWngFMra0wZ9b5lbmRzdHJlYW0KZW5kb2JqCjUgMCBvYmoKPDwgL0Jhc2VGb250IC9IZWx2ZXRpY2EgL0VuY29k
aW5nIC9XaW5BbnNpRW5jb2RpbmcgL1N1YnR5cGUgL1R5cGUxIC9UeXBlIC9Gb250ID4+CmVuZG9iago2IDAgb2JqCjw8IC9D
RiA8PCAvU3RkQ0YgPDwgL0F1dGhFdmVudCAvRG9jT3BlbiAvQ0ZNIC9BRVNWMyAvTGVuZ3RoIDMyID4+ID4+IC9GaWx0ZXIg
L1N0YW5kYXJkIC9MZW5ndGggMjU2IC9PIDw4NDk1NzNlNWI4YjhlZDU1MjgxMjkzODg3NWQ3ODY3ZTEzNTg4MGRjYjRhYzI4
ODAyODZhYzk3MDliYjhkNzFmYTc1ZGU2NzQyNzc5NTlkZmZiYWM3Yjk0Y2IxYzVjNjY+IC9PRSA8NzdmODRlNWRjZjJmNzU5
NThlNDAxMTVkMmMzZTlmOTI1YTk4ZGVhYWViOWQwNGYyYzYwYzNiN2UzYzU5Yzc0OT4gL1AgLTQgL1Blcm1zIDxkZTRjZDVl
NzZmYzg4MWZkZmRlMDBjNDU3NjVlZDlhNz4gL1IgNiAvU3RtRiAvU3RkQ0YgL1N0ckYgL1N0ZENGIC9VIDwxOWI2NDA2ZmQ0
ZGIyMmQ4OGIxYzg5ZDQ2NjNmMjEwN2M2N2ViMjVlNTU3MTE5ZTNjNzNkZjExZGVlNjA2ZGZlMGRhYWE5NjgzOGVkMDRkN2Ix
YTA4YWIxYjBhYjA5OGU+IC9VRSA8YzZjNzU2OTU2MTIxODAyNmIyMWNjMWU2YWI3MGQwZjRmODI5YmRjMjdjZTIxYzZiMTE4
YTA4Yzg1YzdkZjliZj4gL1YgNSA+PgplbmRvYmoKeHJlZgowIDcKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE1IDAw
MDAwIG4gCjAwMDAwMDAxMzAgMDAwMDAgbiAKMDAwMDAwMDE4OSAwMDAwMCBuIAowMDAwMDAwMzE2IDAwMDAwIG4gCjAwMDAw
MDA0NjYgMDAwMDAgbiAKMDAwMDAwMDU2MyAwMDAwMCBuIAp0cmFpbGVyIDw8IC9Sb290IDEgMCBSIC9TaXplIDcgL0lEIFs8
MzkzZDY5MTgzM2Q5MzFiNmE3NmY0YzRmMmM1NmI4OTU+PDM5M2Q2OTE4MzNkOTMxYjZhNzZmNGM0ZjJjNTZiODk1Pl0gL0Vu
Y3J5cHQgNiAwIFIgPj4Kc3RhcnR4cmVmCjExMTAKJSVFT0YK
""")

RECHNUNG = 'Rechnung Nr. 2026-7: Größe über 1.234,56 €\nZweite Zeile, fällig am 31.12.2026'


def _texte(daten):
    with PdfDokument(daten) as doc:
        return [doc.text(n) for n in range(len(doc))]


def test_text_mit_umlauten_und_zeilen():
    assert _texte(pdf_mit_text(RECHNUNG, 'Seite zwei')) == [RECHNUNG, 'Seite zwei']


def test_metadaten():
    info = (b'<</Title(Rechnung)/Author<FEFF004A00F60072006700>/Keywords(a, b)'
            b"/CreationDate(D:20260102030405+01'00')>>")
    daten = pdf_mit_text(RECHNUNG, weitere=[info], info=6)
    m = extract_metadata(daten, 'x.pdf', '.pdf')
    assert (m['title'], m['author'], m['subject'], m['keywords']) == ('Rechnung', 'Jörg', None, ['a', 'b'])
    assert m['creation_date'].isoformat() == '2026-01-02T03:04:05'
    assert m['page_count'] == 1


def test_ausgefuelltes_formularfeld_gehoert_zum_text():
    feld = (b'<</Type/Annot/Subtype/Widget/FT/Tx/T(name)/V(Erika Mustermann)/F 4/Rect[72 600 300 620]'
            b'/AP<</N 7 0 R>>>>')
    aussehen = strom(b'BT /F 11 Tf 2 5 Td (Erika Mustermann) Tj ET',
                     b'/Type/XObject/Subtype/Form/BBox[0 0 228 20]/Resources<</Font<</F 3 0 R>>>>')
    daten = pdf_mit_text('Urlaubsantrag', kopf=b'/Annots[6 0 R]', weitere=[feld, aussehen])
    assert _texte(daten)[0].split() == ['Urlaubsantrag', 'Erika', 'Mustermann']


def test_text_neben_dem_sichtbaren_ausschnitt_zaehlt_nicht():
    # Der Text steht bei y = 770, der Ausschnitt endet bei 400.
    assert _texte(pdf_mit_text('Beschnitt', kopf=b'/CropBox[0 0 595 400]')) == ['']


def test_verschluesselt():
    with pytest.raises(PdfVerschluesselt):
        PdfDokument(VERSCHLUESSELT)


@pytest.mark.parametrize('daten', [b'', b'%PDF-1.7 kaputt', b'kein PDF' * 100])
def test_unlesbar_ist_ein_valueerror(daten):
    with pytest.raises(ValueError, match='nicht lesbar'):
        PdfDokument(daten)


def test_abgeschnitten_behaelt_die_ganzen_seiten():
    # Katalog und Seitenbaum ans Ende, wie Programme sie meist schreiben, dann
    # ab da abschneiden.
    ganz = pdf_mit_text('Seite eins', 'Seite zwei', 'Seite drei')
    baum = ganz.index(b'1 0 obj')
    ohne_baum = ganz[:baum] + ganz[ganz.index(b'3 0 obj'):]
    assert _texte(ohne_baum[:ohne_baum.index(b'xref')]) == ['Seite eins', 'Seite zwei', 'Seite drei']
    assert _texte(ohne_baum[:ohne_baum.index(b'(Seite drei)')])[:2] == ['Seite eins', 'Seite zwei']


def test_abgeschnitten_mit_seiten_im_objektbuendel():
    seite = b'<</Type/Page/MediaBox[0 0 595 842]/Resources<</Font<</F 2 0 R>>>>/Contents 3 0 R>>'
    schrift = b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'
    kopf = b'1 0 2 %d ' % len(seite)
    buendel = strom(zlib.compress(kopf + seite + schrift),
                    b'/Type/ObjStm/N 2/First %d/Filter/FlateDecode' % len(kopf))
    daten = b'%%PDF-1.7\n3 0 obj\n%s\nendobj\n4 0 obj\n%s\nendobj\n' % (
        strom(b'BT /F 11 Tf 72 700 Td (Im Buendel) Tj ET'), buendel)
    assert _texte(daten) == ['Im Buendel']


def test_reparatur_laesst_verschluesseltes_in_ruhe():
    assert repariere(VERSCHLUESSELT[:-200]) is None


def test_reparatur_einer_entpackbombe_endet():
    bombe = strom(zlib.compress(b'1 0 ' * 50_000_000, 9), b'/Type/ObjStm/N 1/First 4/Filter/FlateDecode')
    assert repariere(zusammensetzen([bombe])) is None


def _buendel(inhalt, anzahl, erster):
    return strom(zlib.compress(inhalt, 9), b'/Type/ObjStm/N %d/First %d/Filter/FlateDecode' % (anzahl, erster))


@pytest.mark.parametrize('anzahl', [9_000, 5_000_000])
def test_reparatur_mit_zurueckspringenden_orten_bleibt_schnell(anzahl):
    # Jedes zweite Objekt reicht angeblich bis ans Ende von 20 MB.
    kopf = b''.join(b'%d 0 %d 20000000 ' % (n, n + 1) for n in range(10, 9_010, 2))
    falle = zusammensetzen([_buendel(kopf + b' ' * 20_000_000, anzahl, len(kopf))])
    beginn = time.monotonic()
    assert repariere(falle) is None
    assert time.monotonic() - beginn < 3


def test_reparatur_mit_riesigem_verzeichnis_braucht_wenig_speicher():
    zahlen = b'1 ' * 8_000_000
    falle = zusammensetzen([_buendel(zahlen, 8_000_000, len(zahlen))])
    tracemalloc.start()
    try:
        assert repariere(falle) is None
        assert tracemalloc.get_traced_memory()[1] < 100 * 1024 * 1024
    finally:
        tracemalloc.stop()


def test_reparatur_folgt_dem_seitenbaum():
    """Reihenfolge aus /Kids; eine geloeschte Seite taucht nicht wieder auf."""
    ganz = pdf_mit_text('eins', 'zwei', 'geloescht')
    baum = b'2 0 obj\n<</Type/Pages/Count 2/Kids[6 0 R 4 0 R]>>\nendobj\n'
    daten = ganz[ganz.index(b'3 0 obj'):ganz.index(b'xref')] + baum
    assert _texte(b'%PDF-1.7\n' + daten) == ['zwei', 'eins']


def test_viele_threads_zugleich():
    """PDFium ist nicht threadsicher; Flask bedient Anfragen in Threads."""
    daten = pdf_mit_text(*[f'{RECHNUNG} {n}' for n in range(20)])
    soll = _texte(daten)
    ergebnisse = []
    threads = [threading.Thread(target=lambda: ergebnisse.extend(_texte(daten) == soll for _ in range(10)))
               for _ in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert ergebnisse == [True] * 80
