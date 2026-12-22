// Generuje PDF (A4) dokumentów ochrony dzieci z Markdown w docs/ochrona-dzieci/.
//   node scripts/ochrona-dzieci-pdf.mjs                    → wersja skrócona (plakat, 1 strona)
//   node scripts/ochrona-dzieci-pdf.mjs <plik.md> [cel.pdf] → dowolny dokument (np. pełne standardy do podpisu)
//   node scripts/ochrona-dzieci-pdf.mjs <plik.md> <cel.pdf> "Załącznik nr 7" → tylko sekcja od nagłówka ## z tym tekstem
//     do następnego podziału strony (formularz do osobnego wydruku)
// Komentarz HTML na końcu pliku (źródła, uwagi) nie trafia do PDF.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { marked } from 'marked';

const KATALOG = fileURLToPath(new URL('../../../docs/ochrona-dzieci/', import.meta.url));
const zrodlo = process.argv[2] ?? 'standardy-wersja-skrocona.md';
const plakat = zrodlo === 'standardy-wersja-skrocona.md';
const caly = readFileSync(KATALOG + zrodlo, 'utf8').split('<!--')[0];
const sekcja = process.argv[4];
const md = sekcja ? wytnijSekcje(caly, sekcja) : caly;

function wytnijSekcje(tekst, naglowek) {
  // Zwykłe porównanie tekstu (bez RegExp z argumentu wiersza poleceń).
  const linia = tekst.split('\n').find((l) => l.startsWith('## ') && l.includes(naglowek));
  const poczatek = linia === undefined ? -1 : tekst.indexOf(linia);
  if (poczatek < 0) throw new Error(`Brak sekcji „${naglowek}” w ${zrodlo}`);
  const reszta = tekst.slice(poczatek);
  const koniec = reszta.indexOf('<div class="nowa-strona">');
  return koniec < 0 ? reszta : reszta.slice(0, koniec);
}
// Czcionki osadzone jako data URL — strona z setContent() nie może czytać plików file://.
const font = (pakiet, plik) =>
  `url(data:font/woff2;base64,${readFileSync(new URL(`../node_modules/@fontsource-variable/${pakiet}/files/${plik}`, import.meta.url)).toString('base64')})`;

const wspolne = `
@font-face { font-family: 'EB Garamond'; font-weight: 400 800; src: ${font('eb-garamond', 'eb-garamond-latin-ext-wght-normal.woff2')}; }
@font-face { font-family: 'EB Garamond'; font-weight: 400 800; src: ${font('eb-garamond', 'eb-garamond-latin-wght-normal.woff2')}; unicode-range: U+0000-00FF; }
@font-face { font-family: 'Instrument Sans'; font-weight: 400 800; src: ${font('instrument-sans', 'instrument-sans-latin-ext-wght-normal.woff2')}; }
@font-face { font-family: 'Instrument Sans'; font-weight: 400 800; src: ${font('instrument-sans', 'instrument-sans-latin-wght-normal.woff2')}; unicode-range: U+0000-00FF; }
body { color: #2a2420; }
h1 { font: 600 24pt/1.1 'EB Garamond', serif; color: #8c3439; margin: 0 0 4pt; }
strong { color: #1c1a18; }`;

const stylPlakat = `
@page { size: A4; margin: 14mm 16mm; }
body { font: 10.6pt/1.42 'Instrument Sans', sans-serif; }
h1 + p { margin: 0 0 8pt; font-size: 10.2pt; }
h2 { font: 600 14.5pt/1.2 'EB Garamond', serif; color: #8c3439; margin: 10pt 0 4pt; border-bottom: 1.2pt solid #e6dece; padding-bottom: 2pt; }
ul { margin: 0; padding-left: 14pt; } li { margin: 0 0 3pt; } p { margin: 0 0 5pt; }
hr { border: 0; border-top: 1pt solid #e6dece; margin: 10pt 0 6pt; }
em { color: #655f58; font-size: 9pt; }`;

// Dokument do podpisu: czarno-biały druk, numerowane listy (1., a), pola do wypełnienia, załączniki od nowej strony.
const stylDokument = `
@page { size: A4; margin: 18mm 18mm 20mm; }
body { font: 10.5pt/1.45 'Instrument Sans', sans-serif; }
h1 + p { margin: 0 0 4pt; font-size: 11pt; }
h1 + p + p { font-size: 9.5pt; color: #4a443e; margin-bottom: 10pt; }
h2 { font: 600 14pt/1.2 'EB Garamond', serif; color: #8c3439; margin: 14pt 0 5pt; border-bottom: 1pt solid #d9cfbd; padding-bottom: 2pt; break-after: avoid; }
h3 { font: 600 11.5pt/1.25 'EB Garamond', serif; margin: 9pt 0 3pt; break-after: avoid; }
p { margin: 0 0 5pt; text-align: justify; }
ol, ul { margin: 0 0 5pt; padding-left: 16pt; } li { margin: 0 0 2.5pt; text-align: justify; }
ol ol { list-style: lower-alpha; }
li > ol, li > ul { margin-top: 2.5pt; }
.nowa-strona { break-after: page; }
.linia { display: inline-block; min-width: 45mm; border-bottom: 0.8pt dotted #555; height: 1em; vertical-align: bottom; }
.linia.dluga { min-width: 100mm; } .linia.krotka { min-width: 22mm; }
li > .linia.dluga { display: block; width: 100%; margin: 7pt 0 0; }
.pole { margin: 0 0 9pt; text-align: left; }
.podpis { display: flex; justify-content: space-between; gap: 20mm; margin-top: 22pt; break-inside: avoid; }
.podpis > div { flex: 1; font-size: 8.5pt; color: #4a443e; text-align: center; }
.podpis .linia { display: block; width: 100%; min-width: 0; margin-bottom: 3pt; height: 26pt; }
.pieczec { margin-top: 6pt; font-size: 8.5pt; color: #4a443e; }
table { width: 100%; border-collapse: collapse; margin: 6pt 0; font-size: 9.5pt; }
th, td { border: 0.8pt solid #888; padding: 4pt 5pt; vertical-align: top; text-align: left; }
.formularz th { width: 42%; font-weight: 600; background: #f4efe6; }
.formularz td { height: 26pt; } .formularz td.wysoki { height: 70pt; }
.rejestr th { font-size: 8pt; background: #f4efe6; } .rejestr td { height: 30pt; }
.rejestr td:first-child { width: 6mm; text-align: center; }`;

const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>${wspolne}${plakat ? stylPlakat : stylDokument}</style></head><body>${marked.parse(md)}</body></html>`;

const przegladarka = await chromium.launch();
const strona = await przegladarka.newPage();
await strona.setContent(html, { waitUntil: 'load' });
await strona.evaluate(() => document.fonts.ready);
const cel = process.argv[3] ?? KATALOG + zrodlo.replace(/\.md$/, '.pdf');
await strona.pdf({
  path: cel,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  ...(plakat
    ? {}
    : {
        displayHeaderFooter: true,
        headerTemplate: '<span></span>',
        footerTemplate:
          '<div style="width:100%;font:8px sans-serif;color:#777;padding:0 18mm;display:flex;justify-content:space-between"><span>Standardy ochrony małoletnich — Parafia św. M. M. Kolbego w Łubianie</span><span>strona <span class="pageNumber"></span> z <span class="totalPages"></span></span></div>',
      }),
});
await przegladarka.close();
console.log(`PDF: ${cel}`);
