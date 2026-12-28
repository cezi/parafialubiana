// Generuje ikony aplikacji (E3-1) z jednego rysunku kościółka (wektor na wzór logo ze starej strony).
// Uruchom po zmianie rysunku lub kolorów: node scripts/ikony.mjs
//
// public/favicon.svg, public/favicon.ico (32 px)      — karta przeglądarki
// public/apple-touch-icon.png (180 px, bez przezroczystości) — iOS „Do ekranu początkowego” (iOS sam zaokrągla rogi)
// public/ikony/ikona-{96,192,512}.png                  — manifest, purpose „any” (zaokrąglony kwadrat)
// public/ikony/ikona-maskable-{192,512}.png            — manifest, purpose „maskable” (Android przycina do koła/kształtu;
//                                                        rysunek mieści się w bezpiecznej strefie: koło 80% szerokości)
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const BORDO = '#8c3439';
const JASNY = '#fbf8f2';

/** Rysunek 512×512. skala: wielkość kościółka; zaokraglenie: promień rogów tła (0 = pełny kwadrat). */
function svg({ skala = 1, zaokraglenie = 0 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${zaokraglenie}" fill="${BORDO}"/>
  <g transform="translate(256 256) scale(${skala}) translate(-256 -251)">
    <g fill="${JASNY}">
      <rect x="248" y="92" width="16" height="74" rx="2"/>
      <rect x="222" y="112" width="68" height="15" rx="2"/>
      <path d="M256 160 C 262 200, 270 222, 286 240 L 286 262 L 380 318 L 362 318 L 362 410 L 150 410 L 150 318 L 132 318 L 226 262 L 226 240 C 242 222, 250 200, 256 160 Z"/>
    </g>
    <rect x="236" y="340" width="40" height="70" fill="${BORDO}"/>
    <rect x="254.5" y="340" width="3" height="70" fill="${JASNY}"/>
  </g>
</svg>
`;
}

const png = (zrodlo, bok) =>
  sharp(Buffer.from(zrodlo)).resize(bok, bok).png({ compressionLevel: 9 }).toBuffer();

/** ICO z jednym obrazem PNG (format akceptowany przez wszystkie współczesne przeglądarki). */
function ico(pngBuf, bok) {
  const naglowek = Buffer.alloc(22);
  naglowek.writeUInt16LE(0, 0); // zarezerwowane
  naglowek.writeUInt16LE(1, 2); // typ: ikona
  naglowek.writeUInt16LE(1, 4); // liczba obrazów
  naglowek.writeUInt8(bok, 6);
  naglowek.writeUInt8(bok, 7);
  naglowek.writeUInt8(0, 8); // paleta
  naglowek.writeUInt8(0, 9);
  naglowek.writeUInt16LE(1, 10); // płaszczyzny
  naglowek.writeUInt16LE(32, 12); // bity na piksel
  naglowek.writeUInt32LE(pngBuf.length, 14);
  naglowek.writeUInt32LE(22, 18); // przesunięcie danych
  return Buffer.concat([naglowek, pngBuf]);
}

const zwykla = svg({ skala: 1.12, zaokraglenie: 96 });
const pelna = svg({ skala: 1.12 });
const maskable = svg({ skala: 0.95 });

const katalog = new URL('../public/ikony/', import.meta.url);
mkdirSync(katalog, { recursive: true });
const zapisz = (sciezka, dane) => {
  writeFileSync(new URL(sciezka, import.meta.url), dane);
  console.log(`zapisano ${fileURLToPath(new URL(sciezka, import.meta.url))}`);
};

zapisz('../public/favicon.svg', zwykla);
zapisz('../public/favicon.ico', ico(await png(zwykla, 32), 32));
zapisz('../public/apple-touch-icon.png', await png(pelna, 180));
for (const bok of [96, 192, 512]) zapisz(`../public/ikony/ikona-${bok}.png`, await png(zwykla, bok));
for (const bok of [192, 512]) zapisz(`../public/ikony/ikona-maskable-${bok}.png`, await png(maskable, bok));
