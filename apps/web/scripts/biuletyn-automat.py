"""Automat biuletynu (workflow biuletyn-automat.yml): odchudza PDF-y i robi okładki z 1. strony.

Dla każdego numeru w src/content/biuletyn/*.yml:
  1. PDF: zmniejsza zdjęcia do jakości ekranowej — plik nadpisywany tylko przy zysku ≥10%,
     więc już odchudzone PDF-y zostają bez zmian.
  2. Okładka: <nazwa-pdf>-okladka.webp (600 px szerokości) z 1. strony PDF — tworzona, gdy jej brak
     albo gdy wpis wskazuje inną okładkę (np. po podmianie PDF-a); pole `okladka:` wpisywane do pliku yml.
  3. Strony do czytania w aplikacji (/biuletyn/<id>/): obrazy WebP każdej strony
     (public/uploads/biuletyn/strony/<id>/) i ich tekst (src/data/biuletyn/<id>.json, dla czytników ekranu
     i wyszukiwarek). Tworzone od nowa, gdy zmieni się PDF (suma SHA-256); po usuniętych numerach sprzątane.
Skrypt można uruchamiać wielokrotnie — bez zmian w treści nic nie zmienia.

Użycie (z katalogu apps/web): python scripts/biuletyn-automat.py
Wymaga: pip install pymupdf pillow
"""

import glob
import hashlib
import json
import os
import re
import shutil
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
SZEROKOSC_STRONY = 1200  # ostre na telefonie (ekran ~400 pt × 3) i czytelne po powiększeniu
STRONY_OBRAZY = 'public/uploads/biuletyn/strony'
STRONY_DANE = 'src/data/biuletyn'
JEDNOLITEROWE = {'W', 'Z', 'I', 'A', 'O', 'U'}  # polskie słowa jednoliterowe (inicjał + spacja)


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


def suma(sciezka: str) -> str:
    with open(sciezka, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def akapity(strona: pymupdf.Page) -> list[str]:
    """Tekst strony jako akapity (bloki tekstu PDF); inicjał (jedna wielka litera) doklejany do bloku po nim."""
    wynik: list[str] = []
    inicjal = ''
    for blok in strona.get_text('blocks'):
        if blok[6] != 0:  # 0 = tekst, 1 = obraz
            continue
        tekst = re.sub(r'-\n(?=[a-ząćęłńóśźż])', '', blok[4])  # dzielenie wyrazów na końcu linii
        tekst = re.sub(r'\s+', ' ', tekst).strip()
        if not tekst:
            continue
        if re.fullmatch(r'[A-ZĄĆĘŁŃÓŚŹŻ]', tekst):
            # „W sobotę” — inicjał jest osobnym słowem; „D” + „rugi” — częścią słowa
            inicjal = tekst + ' ' if tekst in JEDNOLITEROWE else tekst
            continue
        if len(tekst) < 60 and re.search(r'LUBIAN.{0,2} ?NR ?\d', tekst):  # stopka strony
            continue
        wynik.append(inicjal + tekst)
        inicjal = ''
    return wynik


def zrob_strony(id_wpisu: str, pdf: str, pdf_url: str) -> None:
    dane_plik = f'{STRONY_DANE}/{id_wpisu}.json'
    hash_pdf = suma(pdf)
    if os.path.isfile(dane_plik):
        with open(dane_plik, encoding='utf-8') as f:
            if json.load(f).get('sha256') == hash_pdf:
                return
    katalog = f'{STRONY_OBRAZY}/{id_wpisu}'
    shutil.rmtree(katalog, ignore_errors=True)
    os.makedirs(katalog)
    strony = []
    with pymupdf.open(pdf) as doc:
        for i, strona in enumerate(doc, start=1):
            skala = SZEROKOSC_STRONY / strona.rect.width
            pix = strona.get_pixmap(matrix=pymupdf.Matrix(skala, skala), alpha=False)
            obraz = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
            nazwa = f'strona-{i:02d}.webp'
            obraz.save(f'{katalog}/{nazwa}', 'WEBP', quality=72, method=6)
            strony.append(
                {
                    'obraz': f'/uploads/biuletyn/strony/{id_wpisu}/{nazwa}',
                    'szer': obraz.width,
                    'wys': obraz.height,
                    'tekst': akapity(strona),
                }
            )
    os.makedirs(STRONY_DANE, exist_ok=True)
    with open(dane_plik, 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'pdf': pdf_url, 'sha256': hash_pdf, 'strony': strony}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'{id_wpisu}: {len(strony)} stron do czytania')


def sprzataj(id_wpisow: set[str]) -> None:
    for dane in glob.glob(f'{STRONY_DANE}/*.json'):
        if os.path.basename(dane)[: -len('.json')] not in id_wpisow:
            os.remove(dane)
            print(f'{dane}: usunięty (brak numeru)')
    for katalog in glob.glob(f'{STRONY_OBRAZY}/*/'):
        if os.path.basename(os.path.normpath(katalog)) not in id_wpisow:
            shutil.rmtree(katalog)
            print(f'{katalog}: usunięty (brak numeru)')


def pole(tekst: str, nazwa: str) -> str | None:
    m = re.search(rf'^{nazwa}:[ \t]*(.*?)[ \t]*$', tekst, re.M)
    return m.group(1).strip('\'"') or None if m else None


def ustaw_okladke(tekst: str, wartosc: str) -> str:
    if re.search(r'^okladka:', tekst, re.M):
        return re.sub(r'^okladka:.*$', f'okladka: {wartosc}', tekst, count=1, flags=re.M)
    return re.sub(r'^(pdf:.*)$', rf'\1\nokladka: {wartosc}', tekst, count=1, flags=re.M)


def main() -> int:
    bledy = 0
    id_wpisow: set[str] = set()
    for wpis in sorted(glob.glob(f'{TRESC}/*.yml')):
        id_wpisu = os.path.basename(wpis)[: -len('.yml')]
        id_wpisow.add(id_wpisu)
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
        zrob_strony(id_wpisu, pdf, pdf_url)
    if not bledy:
        sprzataj(id_wpisow)
    return 1 if bledy else 0


if __name__ == '__main__':
    sys.exit(main())
