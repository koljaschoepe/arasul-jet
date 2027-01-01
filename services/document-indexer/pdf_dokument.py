"""
PDF lesen mit PDFium (pypdfium2): oeffnen, Seiten zaehlen, Text, Metadaten, Bild.

Die eine Stelle im Dienst, die PDFium anfasst. Drei Dinge haelt sie ein:

* PDFium ist nicht threadsicher, und pypdfium2 gibt waehrend eines Aufrufs den
  GIL frei. Flask bedient Anfragen in Threads, also laeuft jeder Aufruf unter
  ``_PDFIUM``, je Seite einzeln: ein langes PDF haelt ein kurzes nicht auf.
* Was geoeffnet ist, wird ausdruecklich geschlossen. Sonst schloesse es die
  Speicherbereinigung, irgendwann und ausserhalb der Sperre.
* Ausgefuellte Formularfelder und Anmerkungen gehoeren zum Text einer Seite.
  PDFium liest nur den Seiteninhalt; ``FPDFPage_Flatten`` zieht beides in der
  geladenen Kopie hinein.
"""

import io
import logging
import re
import threading
from typing import Dict

import pypdfium2 as pdfium
import pypdfium2.raw as pdfium_c

from pdf_reparatur import repariere

logger = logging.getLogger(__name__)

_PDFIUM = threading.RLock()

# Der Trennstrich am Zeilenende: PDFium meldet ihn als U+0002 oder U+FFFE und
# laesst den Umbruch danach weg.
_TRENNSTRICH = re.compile('[\x02\ufffe]\n?')


class PdfVerschluesselt(ValueError):
    """Das PDF verlangt ein Passwort zum Oeffnen."""


class PdfDokument:
    """Ein geoeffnetes PDF. Immer mit ``with`` benutzen."""

    def __init__(self, daten: bytes):
        """
        Raises:
            PdfVerschluesselt: ohne Passwort nicht zu oeffnen.
            ValueError: kein lesbares PDF.
        """
        with _PDFIUM:
            self._pdf = self._oeffnen(daten)
            self._seiten = len(self._pdf)

    @staticmethod
    def _oeffnen(daten: bytes) -> pdfium.PdfDocument:
        """Oeffnen, notfalls ueber `pdf_reparatur`. Ein PDF ohne Seiten ist keines."""
        try:
            pdf = pdfium.PdfDocument(daten)
            if len(pdf) > 0:
                return pdf
            pdf.close()
            grund = 'keine Seiten'
        except pdfium.PdfiumError as e:
            if e.err_code == pdfium_c.FPDF_ERR_PASSWORD:
                raise PdfVerschluesselt('PDF ist verschluesselt') from e
            grund = str(e)

        ersatz = repariere(daten)
        if ersatz is not None:
            try:
                pdf = pdfium.PdfDocument(ersatz)
                if len(pdf) > 0:
                    logger.warning(f'PDF beschaedigt ({grund}), {len(pdf)} Seiten wiederhergestellt')
                    return pdf
                pdf.close()
            except pdfium.PdfiumError as e:
                grund = str(e)
        raise ValueError(f'PDF nicht lesbar: {grund}')

    def __enter__(self) -> 'PdfDokument':
        return self

    def __exit__(self, *_) -> None:
        with _PDFIUM:
            self._pdf.close()

    def __len__(self) -> int:
        return self._seiten

    def metadaten(self) -> Dict[str, str]:
        """Title, Author, Subject, Keywords, CreationDate, ModDate; leer, wo nichts steht."""
        with _PDFIUM:
            return self._pdf.get_metadata_dict()

    def text(self, nummer: int) -> str:
        """Text einer Seite (ab 0) in der Reihenfolge des Dokuments, Zeilen mit ``\\n``."""
        with _PDFIUM:
            try:
                seite = self._pdf.get_page(nummer)
            except pdfium.PdfiumError as e:
                # Eine kaputte Seite kostet nicht das ganze Dokument.
                logger.warning(f'PDF-Seite {nummer + 1} nicht lesbar: {e}')
                return ''
            try:
                if pdfium_c.FPDFPage_GetAnnotCount(seite) > 0:
                    if pdfium_c.FPDFPage_Flatten(seite, pdfium_c.FLAT_NORMALDISPLAY) == pdfium_c.FLATTEN_SUCCESS:
                        seite.close()
                        seite = self._pdf.get_page(nummer)
                textseite = seite.get_textpage()
                try:
                    roh = _sichtbarer_text(textseite)
                finally:
                    textseite.close()
            finally:
                seite.close()
        return _TRENNSTRICH.sub('-\n', roh.replace('\r\n', '\n').replace('\r', '\n'))

    def bildpixel(self, nummer: int) -> int:
        """Pixel aller eingebetteten Bilder einer Seite, ohne sie auszupacken.

        Ein mehrfach gezeichnetes Bild zaehlt einmal.
        """
        with _PDFIUM:
            seite = self._pdf.get_page(nummer)
            try:
                bilder = set()
                for bild in seite.get_objects(filter=[pdfium_c.FPDF_PAGEOBJ_IMAGE]):
                    breite, hoehe = bild.get_px_size()
                    laenge = pdfium_c.FPDFImageObj_GetImageDataRaw(bild, None, 0)
                    bilder.add((breite, hoehe, laenge))
                return sum(breite * hoehe for breite, hoehe, _ in bilder)
            finally:
                seite.close()

    def als_png(self, nummer: int, max_kante: int, max_dpi: int = 200) -> bytes:
        """Eine Seite als PNG, lange Kante hoechstens ``max_kante`` Pixel."""
        with _PDFIUM:
            # Vor dem Laden der Seite: nur so zeichnet PDFium Formularfelder mit.
            self._pdf.init_forms()
            seite = self._pdf.get_page(nummer)
            try:
                lang = max(seite.get_size()) or 1
                flaeche = seite.render(scale=min(max_kante / lang, max_dpi / 72), rev_byteorder=True)
                try:
                    puffer = io.BytesIO()
                    flaeche.to_pil().save(puffer, format='PNG')
                finally:
                    flaeche.close()
            finally:
                seite.close()
        return puffer.getvalue()


def _sichtbarer_text(textseite) -> str:
    """Der Text im sichtbaren Ausschnitt der Seite.

    ``get_text_bounded`` kennt den Ausschnitt und volles Unicode, verliert aber
    Leerzeichen an Zeilenenden; ``get_text_range`` behaelt sie, liest dafuer auch,
    was neben dem Ausschnitt liegt. Sagen beide dasselbe, gilt das zweite.
    """
    sichtbar = textseite.get_text_bounded()
    ganz = textseite.get_text_range()
    return ganz if ''.join(ganz.split()) == ''.join(sichtbar.split()) else sichtbar
