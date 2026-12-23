// E2-7: porównanie treści stron WordPress (migration/wp/pages/*.md) z nową stroną (apps/web/dist/).
// Dla każdego zdania ze starej strony sprawdza, ile jego słów (≥ 4 litery) występuje na odpowiednich nowych stronach.
// Zdanie z pokryciem < 80% trafia do listy „do sprawdzenia” — potem opisujemy, czy to celowe pominięcie.
// Uruchom po `npm run build` w apps/web:  node porownanie.mjs  → wypisuje raport w Markdown na stdout.
import { existsSync, readFileSync } from 'node:fs';

const DIST = new URL('../apps/web/dist/', import.meta.url);
const WP = new URL('./wp/pages/', import.meta.url);

// Strona WP → nowe strony, na których powinna być jej treść.
// Strony z danymi osób (intencje, ogłoszenia, osoba kontaktowa) są tylko lokalnie — w raporcie bez cytatów.
const MAPA = [
  { wp: 'nabozenstwa', nowe: ['/nabozenstwa/'] },
  { wp: 'kancelaria-parafialna', nowe: ['/kancelaria-parafialna/', '/polityka-prywatnosci/'] },
  { wp: 'z-zycia-kosciola', nowe: ['/kancelaria-parafialna/', '/'] },
  { wp: 'duszpasterstwo', nowe: ['/duszpasterstwo/', '/terminarz/2027-01-10-msza-z-grupa-otwarte-drzwi/'] },
  { wp: 'grupy', nowe: ['/duszpasterstwo/'] },
  { wp: 'historia-parafii', nowe: ['/historia-parafii/', '/duszpasterze/'] },
  { wp: 'regulamin-cmentarza-parafialnego', nowe: ['/cmentarz/'] },
  { wp: 'ochrona-dzieci-i-mlodziezy', nowe: ['/ochrona-dzieci-i-mlodziezy/'], prywatna: true },
  { wp: 'ogloszenia-parafialne', nowe: ['/', '/ogloszenia/', '/nabozenstwa/'], prywatna: true, tygodniowa: true },
  { wp: 'intencje-mszalne', nowe: ['/intencje-mszalne/'], prywatna: true, tygodniowa: true },
];

const normalizuj = (t) =>
  t
    .toLowerCase()
    .replace(/&nbsp;|\u00a0/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/g, ' ')
    .replace(/(\d)\.(\d\d)/g, '$1:$2') // „8.30” = „8:30”
    .replace(/[^\p{L}\p{N}:]+/gu, ' ')
    .trim();

const slowa = (t) => normalizuj(t).split(' ').filter((s) => s.length >= 4 || /\d/.test(s));

function tekstHtml(sciezka) {
  const plik = new URL(`.${sciezka}index.html`, DIST);
  if (!existsSync(plik)) {
    console.warn(`Uwaga: brak zbudowanej strony ${sciezka} (usunięta w panelu albo brak npm run build w apps/web)`);
    return '';
  }
  const html = readFileSync(plik, 'utf8');
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html;
  const stopka = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';
  return (main + stopka).replace(/<[^>]+>/g, ' ');
}

function zdaniaWp(md) {
  const tresc = md.replace(/^---[\s\S]*?---/, '').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
  return tresc
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .split(/(?<=[.!?:;])\s+|\n\s*\n|\n[-–•*]\s|\n(?=\*\*)/)
    .map((z) => z.replace(/[*_#>]/g, '').replace(/\s+/g, ' ').trim())
    .filter((z) => slowa(z).length >= 4);
}

const wiersze = [];
const doSprawdzenia = [];
for (const { wp, nowe, prywatna, tygodniowa } of MAPA) {
  const plik = new URL(`${wp}.md`, WP);
  if (!existsSync(plik)) {
    wiersze.push(`| \`/${wp}/\` | ${nowe.join(', ')} | — | brak eksportu lokalnie |`);
    continue;
  }
  const nowySlownik = new Set(slowa(nowe.map(tekstHtml).join(' ')));
  const zdania = zdaniaWp(readFileSync(plik, 'utf8'));
  let pokryte = 0;
  const braki = [];
  for (const z of zdania) {
    const s = slowa(z);
    const udzial = s.filter((x) => nowySlownik.has(x)).length / s.length;
    if (udzial >= 0.8) pokryte++;
    else braki.push({ z, udzial });
  }
  const proc = zdania.length ? Math.round((100 * pokryte) / zdania.length) : 100;
  const uwaga = tygodniowa
    ? 'treść tygodniowa — przy starcie wprowadza redaktor'
    : prywatna
      ? 'dane osób — braki bez cytatów'
      : braki.length
        ? `${braki.length} do sprawdzenia`
        : 'komplet';
  wiersze.push(`| \`/${wp}/\` | ${nowe.map((n) => `\`${n}\``).join(', ')} | ${pokryte}/${zdania.length} (${proc}%) | ${uwaga} |`);
  if (!prywatna && braki.length) doSprawdzenia.push({ wp, braki });
}

console.log('| Strona WordPress | Nowe strony | Zdania obecne (≥ 80% słów) | Uwagi |');
console.log('|---|---|---|---|');
console.log(wiersze.join('\n'));
for (const { wp, braki } of doSprawdzenia) {
  console.log(`\n#### \`/${wp}/\` — zdania do sprawdzenia\n`);
  for (const { z, udzial } of braki) console.log(`- (${Math.round(udzial * 100)}%) ${z.length > 220 ? z.slice(0, 220) + '…' : z}`);
}
