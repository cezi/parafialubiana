"""Odchudza PDF-y biuletynu wgrane z panelu (zmniejsza zdjęcia do jakości ekranowej).

Użycie: python scripts/odchudz-pdf.py PLIK.pdf [...]
Plik jest nadpisywany tylko wtedy, gdy wynik jest co najmniej o 10% mniejszy —
już odchudzone PDF-y zostają bez zmian (skrypt można uruchamiać wielokrotnie).
Wymaga: pip install pymupdf
"""

import os
import sys
import tempfile

import pymupdf

DPI_PROG = 200  # zdjęcia gęstsze niż to…
DPI_CEL = 150  # …zmniejszamy do 150 dpi (wystarcza na ekran i domowy wydruk)
JAKOSC_JPEG = 75
MIN_ZYSK = 0.10


def odchudz(sciezka: str) -> None:
    przed = os.path.getsize(sciezka)
    with pymupdf.open(sciezka) as doc:
        doc.rewrite_images(dpi_threshold=DPI_PROG, dpi_target=DPI_CEL, quality=JAKOSC_JPEG)
        fd, tymczasowy = tempfile.mkstemp(suffix='.pdf', dir=os.path.dirname(sciezka) or '.')
        os.close(fd)
        doc.save(tymczasowy, garbage=4, deflate=True, use_objstms=True)
    po = os.path.getsize(tymczasowy)
    if po <= przed * (1 - MIN_ZYSK):
        os.replace(tymczasowy, sciezka)
        print(f'{sciezka}: {przed / 1e6:.1f} MB -> {po / 1e6:.1f} MB')
    else:
        os.remove(tymczasowy)
        print(f'{sciezka}: bez zmian ({przed / 1e6:.1f} MB, zysk ponizej {MIN_ZYSK:.0%})')


if __name__ == '__main__':
    for plik in sys.argv[1:]:
        odchudz(plik)
