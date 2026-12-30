// Lista plików „powłoki” do precache service workera (E3-2): pliki z /_astro/, do których odwołują się
// publiczne strony (HTML) i ich arkusze CSS (fonty). Bez panelu /admin/ — Sveltia to ok. 24 MB fragmentów
// w tym samym katalogu /_astro/, więc filtr po ścieżce nie wystarcza.
// Fonty: tylko podzbiory łacińskie (latin, latin-ext) — pozostałe (cyrylica, greka…) przeglądarka pobiera
// tylko dla takich znaków, których na stronie nie ma.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** @param {string} katalog @returns {string[]} */
function plikiHtml(katalog) {
  return readdirSync(katalog, { recursive: true, withFileTypes: true })
    .filter((w) => w.isFile() && w.name.endsWith('.html'))
    .map((w) => join(w.parentPath, w.name));
}

/**
 * @param {string} dist katalog zbudowanej strony
 * @returns {Set<string>} adresy, np. „/_astro/Uklad.BCfpef8v.css”
 */
export function plikiPowloki(dist) {
  const wynik = new Set();
  const css = new Set();
  for (const plik of plikiHtml(dist)) {
    const sciezka = relative(dist, plik).split(sep).join('/');
    if (sciezka.startsWith('admin/')) continue;
    for (const [adres] of readFileSync(plik, 'utf8').matchAll(/\/_astro\/[^"'\s,)]+/g)) {
      wynik.add(adres);
      if (adres.endsWith('.css')) css.add(adres);
    }
  }
  // Wspólne fragmenty JS importowane przez skrypty stron („./pobierz-pdf.X.js”) — rekurencyjnie.
  const doSprawdzenia = [...wynik].filter((a) => a.endsWith('.js'));
  while (doSprawdzenia.length > 0) {
    const skrypt = /** @type {string} */ (doSprawdzenia.pop());
    for (const [, nazwa] of readFileSync(join(dist, skrypt), 'utf8').matchAll(/["']\.\/([^"']+\.js)["']/g)) {
      const adres = `/_astro/${nazwa}`;
      if (!wynik.has(adres)) {
        wynik.add(adres);
        doSprawdzenia.push(adres);
      }
    }
  }
  for (const arkusz of css) {
    const tresc = readFileSync(join(dist, arkusz), 'utf8');
    for (const [, adres] of tresc.matchAll(/url\(["']?(\/_astro\/[^"')]+)["']?\)/g)) {
      if (!adres.endsWith('.woff2') || /-latin(-ext)?-/.test(adres)) wynik.add(adres);
    }
  }
  return wynik;
}
