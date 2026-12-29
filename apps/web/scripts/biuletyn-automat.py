"""Automat biuletynu (workflow biuletyn-automat.yml): odchudza PDF-y i robi okładki z 1. strony.

Dla każdego numeru w src/content/biuletyn/*.yml:
  1. PDF: zmniejsza zdjęcia do jakości ekranowej — plik nadpisywany tylko przy zysku ≥10%,
     więc już odchudzone PDF-y zostają bez zmian.
  2. Okładka: <nazwa-pdf>-okladka.webp (600 px szerokości) z 1. strony PDF — tworzona, gdy jej brak
     albo gdy wpis wskazuje inną okładkę (np. po podmianie PDF-a); pole `okladka:` wpisywane do pliku yml.
Skrypt można uruchamiać wielokrotnie — bez zmian w treści nic nie zmienia.

Użycie (z katalogu apps/web): python scripts/biuletyn-automat.py
Wymaga: pip install pymupdf pillow
"""

import glob
import os
import re
import sys
import tempfile

import pymupdf
from PIL import Image

TRESC = 'src/content/biuletyn'
PUBLIC = 'public'
DPI_PROG = 200  # zdjęcia gęstsze niż to…
DPI_CEL = 150  # …zmniejszamy do 150 dpi (wystarcza na ekran i domowy wydruk)
JAKOSC_JPEG = 75
MIN_ZYSK = 0.10
SZEROKOSC_OKLADKI = 600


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
        print(f'{sciezka}: odchudzony {przed / 1e6:.1f} MB -> {po / 1e6:.1f} MB')
    else:
        os.remove(tymczasowy)
        print(f'{sciezka}: bez zmian ({przed / 1e6:.1f} MB)')


def zrob_okladke(pdf: str, cel: str) -> None:
    with pymupdf.open(pdf) as doc:
        strona = doc[0]
        skala = SZEROKOSC_OKLADKI / strona.rect.width
        pix = strona.get_pixmap(matrix=pymupdf.Matrix(skala, skala), alpha=False)
        obraz = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    obraz.save(cel, 'WEBP', quality=80, method=6)
    print(f'{cel}: nowa okładka {obraz.width}x{obraz.height}')


def pole(tekst: str, nazwa: str) -> str | None:
    m = re.search(rf'^{nazwa}:[ \t]*(.*?)[ \t]*$', tekst, re.M)
    return m.group(1).strip('\'"') or None if m else None


def ustaw_okladke(tekst: str, wartosc: str) -> str:
    if re.search(r'^okladka:', tekst, re.M):
        return re.sub(r'^okladka:.*$', f'okladka: {wartosc}', tekst, count=1, flags=re.M)
    return re.sub(r'^(pdf:.*)$', rf'\1\nokladka: {wartosc}', tekst, count=1, flags=re.M)


def main() -> int:
    bledy = 0
    for wpis in sorted(glob.glob(f'{TRESC}/*.yml')):
        with open(wpis, encoding='utf-8') as f:
            tekst = f.read()
        pdf_url = pole(tekst, 'pdf')
        if not pdf_url or not pdf_url.endswith('.pdf'):
            print(f'{wpis}: brak pola pdf — pomijam')
            continue
        pdf = PUBLIC + pdf_url
        if not os.path.isfile(pdf):
            print(f'{wpis}: brak pliku {pdf}', file=sys.stderr)
            bledy += 1
            continue
        odchudz(pdf)
        okladka_url = pdf_url[: -len('.pdf')] + '-okladka.webp'
        if pole(tekst, 'okladka') != okladka_url or not os.path.isfile(PUBLIC + okladka_url):
            zrob_okladke(pdf, PUBLIC + okladka_url)
            with open(wpis, 'w', encoding='utf-8', newline='\n') as f:
                f.write(ustaw_okladke(tekst, okladka_url))
            print(f'{wpis}: okladka: {okladka_url}')
    return 1 if bledy else 0


if __name__ == '__main__':
    sys.exit(main())
