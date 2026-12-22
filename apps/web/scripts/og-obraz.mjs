// Generuje obraz podglądu linków (Open Graph, 1200×630): public/og-parafia.jpg.
// Uruchom po zmianie zdjęcia kościoła lub nazwy: node scripts/og-obraz.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const plik = (sciezka) => readFileSync(new URL(sciezka, import.meta.url)).toString('base64');
const font = (pakiet, nazwa) =>
  `url(data:font/woff2;base64,${plik(`../node_modules/@fontsource-variable/${pakiet}/files/${nazwa}`)})`;

const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>
@font-face { font-family: 'EB Garamond'; font-weight: 400 800; src: ${font('eb-garamond', 'eb-garamond-latin-ext-wght-normal.woff2')}; }
@font-face { font-family: 'EB Garamond'; font-weight: 400 800; src: ${font('eb-garamond', 'eb-garamond-latin-wght-normal.woff2')}; unicode-range: U+0000-00FF; }
@font-face { font-family: 'Instrument Sans'; font-weight: 400 800; src: ${font('instrument-sans', 'instrument-sans-latin-ext-wght-normal.woff2')}; }
@font-face { font-family: 'Instrument Sans'; font-weight: 400 800; src: ${font('instrument-sans', 'instrument-sans-latin-wght-normal.woff2')}; unicode-range: U+0000-00FF; }
html, body { margin: 0; width: 1200px; height: 630px; }
body { display: grid; grid-template-columns: 420px 1fr; background: #efe8db; color: #2a2420; }
.zdjecie { background: url(data:image/jpeg;base64,${plik('../src/assets/kosciol-lubiana.jpg')}) center 35% / cover; }
.tekst { display: flex; flex-direction: column; justify-content: center; padding: 0 72px; border-left: 14px solid #8c3439; }
.kicker { font: 600 22px 'Instrument Sans'; letter-spacing: .14em; text-transform: uppercase; color: #8c3439; margin: 0 0 18px; }
h1 { font: 600 66px/1.05 'EB Garamond'; margin: 0 0 26px; }
p { font: 500 28px/1.35 'Instrument Sans'; margin: 0; color: #4a443e; }
.adres { margin-top: 34px; font-size: 24px; color: #655f58; }
</style></head><body><div class="zdjecie"></div><div class="tekst">
<p class="kicker">Parafia rzymskokatolicka</p>
<h1>Parafia św. Maksymiliana Marii Kolbego</h1>
<p>Łubiana · Diecezja Pelplińska</p>
<p class="adres">Ogłoszenia · Intencje · Msze i nabożeństwa · Terminarz</p>
</div></body></html>`;

const przegladarka = await chromium.launch();
const strona = await przegladarka.newPage({ viewport: { width: 1200, height: 630 } });
await strona.setContent(html, { waitUntil: 'load' });
await strona.evaluate(() => document.fonts.ready);
const cel = fileURLToPath(new URL('../public/og-parafia.jpg', import.meta.url));
await strona.screenshot({ path: cel, type: 'jpeg', quality: 85 });
await przegladarka.close();
console.log(`Obraz OG: ${cel}`);
