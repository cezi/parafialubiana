// Spójność panelu (Sveltia) ze schematami treści (Astro): panel nie może zapisywać pól, których strona nie zna,
// a pola wymagane w schemacie muszą być w panelu. Ścieżki kolekcji muszą istnieć.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Field } from '@sveltia/cms';
import { describe, expect, it } from 'vitest';
import * as s from '../content/schematy';
import { konfiguracja } from './konfiguracja';

type ZObiekt = { shape: Record<string, { safeParse: (v: unknown) => { success: boolean } }> };

const SCHEMATY: Record<string, ZObiekt> = {
  ogloszenia: s.ogloszenia,
  intencje: s.intencje as unknown as ZObiekt,
  wydarzenia: s.wydarzenia() as unknown as ZObiekt,
  nekrologi: s.nekrologi as unknown as ZObiekt,
  kronika: s.kronika() as unknown as ZObiekt,
  biuletyn: s.biuletyn(),
  grupy: s.grupy,
  strony: s.strony,
  parafia: s.ustawieniaParafia,
  msze: s.ustawieniaMsze,
  tematy: s.ustawieniaTematy as unknown as ZObiekt,
  duszpasterze: s.ustawieniaDuszpasterze,
  nabozenstwa: s.ustawieniaNabozenstwa,
  cmentarz: s.ustawieniaCmentarz,
};

const KORZEN_REPO = fileURLToPath(new URL('../../../../', import.meta.url));

type Kolekcja = {
  name: string;
  folder?: string;
  fields?: Field[];
  files?: { name: string; file: string; fields: Field[] }[];
};
const kolekcje = konfiguracja.collections as unknown as Kolekcja[];
const doSprawdzenia = kolekcje.flatMap((k) =>
  k.files
    ? k.files.map((f) => ({ nazwa: f.name, sciezka: f.file, pola: f.fields }))
    : [{ nazwa: k.name, sciezka: k.folder!, pola: k.fields! }],
);

/** Czy pole schematu jest wymagane (nie przechodzi walidacji przy braku wartości). */
const wymagane = (sch: ZObiekt) =>
  Object.entries(sch.shape)
    .filter(([, p]) => !p.safeParse(undefined).success)
    .map(([k]) => k);

describe('panel ↔ schematy treści', () => {
  it('każda kolekcja panelu ma schemat', () => {
    expect(doSprawdzenia.map((d) => d.nazwa).sort()).toEqual(Object.keys(SCHEMATY).sort());
  });

  it.each(doSprawdzenia)(
    '$nazwa: pola panelu istnieją w schemacie, wymagane pola schematu są w panelu',
    ({ nazwa, pola }) => {
      const schemat = SCHEMATY[nazwa]!;
      const wPanelu = pola.map((p) => p.name).filter((n) => n !== 'body');
      const wSchemacie = Object.keys(schemat.shape);
      expect(
        wPanelu.filter((n) => !wSchemacie.includes(n)),
        'pola panelu spoza schematu',
      ).toEqual([]);
      expect(
        wymagane(schemat).filter((n) => !wPanelu.includes(n)),
        'wymagane pola schematu brakujące w panelu',
      ).toEqual([]);
    },
  );

  it.each(doSprawdzenia)('$nazwa: ścieżka istnieje w repozytorium ($sciezka)', ({ sciezka }) => {
    expect(existsSync(KORZEN_REPO + sciezka)).toBe(true);
  });

  it('logowanie przez Sveltia CMS Additions, gałąź main', () => {
    expect(konfiguracja.backend).toMatchObject({
      name: 'github',
      repo: 'cezi/parafialubiana',
      branch: 'main',
      auth_type: 'additions',
    });
  });
});
