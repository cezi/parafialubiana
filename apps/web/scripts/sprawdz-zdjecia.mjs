// CI (E2-9): zdjęcia Kroniki — WebP, ≤ 1600 px, bez EXIF/XMP. Błąd zatrzymuje publikację.
// Sprawdza katalog public/uploads/kronika/ ORAZ każde zdjęcie użyte we wpisach Kroniki (gdyby panel zapisał je gdzie indziej).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { bledyZdjecia } from './zdjecia-kontrola.mjs';

const KATALOG = 'public/uploads/kronika';
const WPISY = 'src/content/kronika';
const pliki = new Set();
(function szukaj(k) {
  if (!existsSync(k)) return;
  for (const n of readdirSync(k)) {
    const p = join(k, n);
    if (statSync(p).isDirectory()) szukaj(p);
    else if (!n.startsWith('.')) pliki.add(p);
  }
})(KATALOG);

const bledy = [];
if (existsSync(WPISY)) {
  for (const n of readdirSync(WPISY).filter((n) => n.endsWith('.md'))) {
    const tekst = readFileSync(join(WPISY, n), 'utf8');
    for (const [, sciezka] of tekst.matchAll(/^\s*-?\s*plik:\s*['"]?(\/uploads\/[^'"\s]+)['"]?\s*$/gm)) {
      const p = join('public', sciezka);
      if (existsSync(p)) pliki.add(p);
      else bledy.push(`${n}: brak pliku zdjęcia ${sciezka}`);
    }
  }
}

bledy.push(...[...pliki].flatMap((p) => bledyZdjecia(p, readFileSync(p))));
if (bledy.length) {
  console.error('Zdjęcia Kroniki do poprawy:\n' + bledy.join('\n'));
  process.exit(1);
}
console.log(`Zdjęcia Kroniki: ${pliki.size} plików WebP ≤ 1600 px, bez metadanych`);
