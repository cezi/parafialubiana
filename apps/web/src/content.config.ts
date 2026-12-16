// Kolekcje treści (E2-1). Zdjęcia i pliki: public/uploads/ (biblioteka mediów panelu), nie optymalizator Astro — pliki w src/content/, edytowane w Sveltia CMS (E2-2). Schematy: src/content/schematy.ts.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import * as s from './content/schematy';

const BAZA = './src/content';
const katalog = (nazwa: string, wzorzec = '**/*.{yml,yaml}') =>
  glob({ pattern: wzorzec, base: `${BAZA}/${nazwa}` });
const plikUstawien = (nazwa: string) => glob({ pattern: `${nazwa}.yml`, base: `${BAZA}/ustawienia` });

export const collections = {
  ogloszenia: defineCollection({ loader: katalog('ogloszenia'), schema: s.ogloszenia }),
  intencje: defineCollection({ loader: katalog('intencje'), schema: s.intencje }),
  wydarzenia: defineCollection({
    loader: katalog('wydarzenia', '**/*.md'),
    schema: s.wydarzenia(),
  }),
  nekrologi: defineCollection({ loader: katalog('nekrologi'), schema: s.nekrologi }),
  kronika: defineCollection({
    loader: katalog('kronika', '**/*.md'),
    schema: s.kronika(),
  }),
  biuletyn: defineCollection({ loader: katalog('biuletyn'), schema: s.biuletyn() }),
  grupy: defineCollection({ loader: katalog('grupy', '**/*.md'), schema: s.grupy }),
  strony: defineCollection({ loader: katalog('strony', '**/*.md'), schema: s.strony }),

  // Ustawienia: po jednym pliku YAML na obszar
  parafia: defineCollection({ loader: plikUstawien('parafia'), schema: s.ustawieniaParafia }),
  msze: defineCollection({ loader: plikUstawien('msze'), schema: s.ustawieniaMsze }),
  tematy: defineCollection({ loader: plikUstawien('tematy'), schema: s.ustawieniaTematy }),
  duszpasterze: defineCollection({ loader: plikUstawien('duszpasterze'), schema: s.ustawieniaDuszpasterze }),
  nabozenstwa: defineCollection({ loader: plikUstawien('nabozenstwa'), schema: s.ustawieniaNabozenstwa }),
  cmentarz: defineCollection({ loader: plikUstawien('cmentarz'), schema: s.ustawieniaCmentarz }),
};
