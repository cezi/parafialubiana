// Sprawdza zbudowane strony (dist/) pod kątem zgodności z CSP z public/_headers:
// brak <style>, brak skryptów inline i atrybutów style="" / on*="" (wymagałyby 'unsafe-inline').
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const pliki = [];
(function szukaj(k) {
  for (const n of readdirSync(k)) {
    const p = join(k, n);
    if (statSync(p).isDirectory()) szukaj(p);
    else if (p.endsWith('.html')) pliki.push(p);
  }
})('dist');

const REGULY = [
  [/<style[\s>]/i, '<style> w HTML'],
  [/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>/i, 'skrypt inline'],
  [/\sstyle="/i, 'atrybut style=""'],
  [/\son[a-z]+="/i, 'atrybut on*=""'],
];

const bledy = pliki.flatMap((p) => {
  const html = readFileSync(p, 'utf8');
  return REGULY.filter(([re]) => re.test(html)).map(([, opis]) => `${p}: ${opis}`);
});

if (bledy.length) {
  console.error('Niezgodne z CSP:\n' + bledy.join('\n'));
  process.exit(1);
}
console.log(`CSP: ${pliki.length} stron bez stylów i skryptów inline`);
