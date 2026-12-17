// Generuje jednostronicowy PDF (A4) wersji skróconej zasad ochrony dzieci — do wywieszenia w kościele.
// Źródło: docs/ochrona-dzieci/standardy-wersja-skrocona.md. Uruchom: node scripts/ochrona-dzieci-pdf.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { marked } from 'marked';

const KATALOG = fileURLToPath(new URL('../../../docs/ochrona-dzieci/', import.meta.url));
// Komentarz z odwołaniami do Wytycznych jest na końcu pliku — do PDF idzie tylko tekst przed nim.
const md = readFileSync(KATALOG + 'standardy-wersja-skrocona.md', 'utf8').split('<!--')[0];
// Czcionki osadzone jako data URL — strona z setContent() nie może czytać plików file://.
const font = (pakiet, plik) =>
  `url(data:font/woff2;base64,${readFileSync(new URL(`../node_modules/@fontsource-variable/${pakiet}/files/${plik}`, import.meta.url)).toString('base64')})`;

const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>
@font-face { font-family: 'EB Garamond'; font-weight: 400 800; src: ${font('eb-garamond', 'eb-garamond-latin-ext-wght-normal.woff2')}; }
@font-face { font-family: 'EB Garamond'; font-weight: 400 800; src: ${font('eb-garamond', 'eb-garamond-latin-wght-normal.woff2')}; unicode-range: U+0000-00FF; }
@font-face { font-family: 'Instrument Sans'; font-weight: 400 800; src: ${font('instrument-sans', 'instrument-sans-latin-ext-wght-normal.woff2')}; }
@font-face { font-family: 'Instrument Sans'; font-weight: 400 800; src: ${font('instrument-sans', 'instrument-sans-latin-wght-normal.woff2')}; unicode-range: U+0000-00FF; }
@page { size: A4; margin: 14mm 16mm; }
body { font: 10.6pt/1.42 'Instrument Sans', sans-serif; color: #2a2420; }
h1 { font: 600 24pt/1.1 'EB Garamond', serif; color: #8c3439; margin: 0 0 4pt; }
h1 + p { margin: 0 0 8pt; font-size: 10.2pt; }
h2 { font: 600 14.5pt/1.2 'EB Garamond', serif; color: #8c3439; margin: 10pt 0 4pt; border-bottom: 1.2pt solid #e6dece; padding-bottom: 2pt; }
ul { margin: 0; padding-left: 14pt; } li { margin: 0 0 3pt; } p { margin: 0 0 5pt; }
strong { color: #1c1a18; } hr { border: 0; border-top: 1pt solid #e6dece; margin: 10pt 0 6pt; }
em { color: #655f58; font-size: 9pt; }
</style></head><body>${marked.parse(md)}</body></html>`;

const przegladarka = await chromium.launch();
const strona = await przegladarka.newPage();
await strona.setContent(html, { waitUntil: 'load' });
await strona.evaluate(() => document.fonts.ready);
const cel = process.argv[2] ?? KATALOG + 'standardy-wersja-skrocona.pdf'; // opcjonalnie inna ścieżka (np. gdy PDF jest otwarty)
await strona.pdf({ path: cel, format: 'A4', printBackground: true, preferCSSPageSize: true });
const strony = await strona.evaluate(() => Math.ceil(document.documentElement.scrollHeight / 1050));
await przegladarka.close();
console.log(`PDF: ${cel} (szacunkowo stron: ${strony})`);
