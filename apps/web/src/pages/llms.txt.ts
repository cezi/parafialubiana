// /llms.txt (propozycja llmstxt.org) — krótki opis parafii i najważniejsze strony dla narzędzi AI.
// Celowo BEZ intencji mszalnych, nekrologów i Kroniki (dane osób — D-16). Adresy docelowej domeny.
import type { APIRoute } from 'astro';
import { daneParafii, godzinyMszy } from '../lib/tresci';

const godz = (lista: string[]) => lista.map((g) => g.replace(/^0/, '')).join(', ');

export const GET: APIRoute = async ({ site }) => {
  const p = await daneParafii();
  const msze = await godzinyMszy();
  const url = (sciezka: string) => new URL(sciezka, site).href;
  const link = (nazwa: string, sciezka: string, opis: string) => `- [${nazwa}](${url(sciezka)}): ${opis}`;

  const tekst = `# ${p.nazwa} w ${p.miejscowosc_miejscownik}

> Parafia rzymskokatolicka w ${p.miejscowosc_miejscownik} (${p.diecezja}). Adres: ${p.ulica}, ${p.kod_miasto}. Proboszcz: ${p.proboszcz}.

Msze święte: w niedziele o ${godz(msze.niedziele)}; w dni powszednie o ${godz(msze.dni_powszednie)}. Aktualne zmiany (święta, odwołania) są w ogłoszeniach i terminarzu.

Kontakt: tel. ${p.telefon_komorkowy}, tel. stacjonarny ${p.telefon_stacjonarny}, e-mail ${p.email}.
Kancelaria parafialna: ${p.kancelaria.replace(/\s+/g, ' ')}

## Najważniejsze strony

${[
  link('Ogłoszenia parafialne', '/ogloszenia/', 'cotygodniowe ogłoszenia, archiwum i tematy'),
  link('Msze i nabożeństwa', '/nabozenstwa/', 'stały porządek Mszy, nabożeństwa, sakramenty'),
  link(
    'Terminarz',
    '/terminarz/',
    'wydarzenia parafialne; kalendarz ICS: ' + url('/terminarz/kalendarz.ics'),
  ),
  link(
    'Kancelaria i kontakt',
    '/kancelaria-parafialna/',
    'godziny kancelarii, telefony, adres, konto parafii',
  ),
  link('Duszpasterze', '/duszpasterze/', 'proboszcz i proboszczowie parafii'),
  link('Duszpasterstwo i grupy', '/duszpasterstwo/', 'grupy i wspólnoty parafialne'),
  link('Historia parafii', '/historia-parafii/', 'kalendarium, dzieje parafii, opis kościoła'),
  link('Nasz Cmentarz', '/cmentarz/', 'regulamin cmentarza parafialnego'),
  link(
    'Ochrona dzieci i młodzieży',
    '/ochrona-dzieci-i-mlodziezy/',
    'standardy, osoba zaufana, telefony zaufania',
  ),
].join('\n')}

## Opcjonalne

${link('Polityka prywatności', '/polityka-prywatnosci/', 'jak strona przetwarza dane')}
${link('Mapa strony', '/sitemap.xml', 'pełna lista adresów')}
`;
  return new Response(tekst, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
