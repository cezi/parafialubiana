// CI (E2-9): zdjęcia Kroniki w public/uploads/kronika/ — WebP, ≤ 1600 px, bez EXIF/XMP. Błąd zatrzymuje publikację.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { bledyZdjecia } from './zdjecia-kontrola.mjs';

const KATALOG = 'public/uploads/kronika';
const pliki = [];
(function szukaj(k) {
  if (!existsSync(k)) return;
  for (const n of readdirSync(k)) {
    const p = join(k, n);
    if (statSync(p).isDirectory()) szukaj(p);
    else if (!n.startsWith('.')) pliki.push(p);
  }
})(KATALOG);

const bledy = pliki.flatMap((p) => bledyZdjecia(p, readFileSync(p)));
if (bledy.length) {
  console.error('Zdjęcia Kroniki do poprawy:\n' + bledy.join('\n'));
  process.exit(1);
}
console.log(`Zdjęcia Kroniki: ${pliki.length} plików WebP ≤ 1600 px, bez metadanych`);
