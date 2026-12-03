// Tematy ogłoszeń (D-15, wariant A): tag przy każdym punkcie ogłoszeń, strony tematyczne /ogloszenia/temat/<slug>/.
// E2-11: lista tematów w ustawieniach edytowanych w Sveltia CMS; tu lista startowa do akceptacji parafii.

export interface Temat {
  slug: string; // stały identyfikator w adresie i w treściach — zmiana nazwy nie zmienia sluga
  nazwa: string;
}

export interface Punkt {
  tresc: string;
  tematy?: string[]; // slugi tematów; nieobowiązkowe
}

export interface Tydzien {
  data: string; // RRRR-MM-DD (niedziela)
  tytul: string;
  punkty: Punkt[];
}

export const TEMATY_STARTOWE: Temat[] = [
  { slug: 'msze-i-nabozenstwa', nazwa: 'Msze i nabożeństwa' },
  { slug: 'sakramenty', nazwa: 'Sakramenty' },
  { slug: 'dzieci-i-mlodziez', nazwa: 'Dzieci i młodzież' },
  { slug: 'dziela-milosierdzia', nazwa: 'Dzieła Miłosierdzia' },
  { slug: 'cmentarz', nazwa: 'Cmentarz' },
  { slug: 'kolekty-i-ofiary', nazwa: 'Kolekty i ofiary' },
  { slug: 'wydarzenia', nazwa: 'Wydarzenia' },
  { slug: 'koleda', nazwa: 'Kolęda' },
];

export interface WpisTematu {
  tydzien: Tydzien;
  punkty: { numer: number; punkt: Punkt }[]; // numer — jak w pełnych ogłoszeniach
}

/** Punkty z danym tematem, pogrupowane po tygodniach (najnowsze najpierw), z numeracją z pełnych ogłoszeń. */
export function punktyTematu(tygodnie: Tydzien[], slug: string): WpisTematu[] {
  return [...tygodnie]
    .sort((a, b) => b.data.localeCompare(a.data))
    .map((tydzien) => ({
      tydzien,
      punkty: tydzien.punkty
        .map((punkt, i) => ({ numer: i + 1, punkt }))
        .filter(({ punkt }) => punkt.tematy?.includes(slug)),
    }))
    .filter((w) => w.punkty.length > 0);
}

/** Tematy z liczbą punktów — do filtrów (tematy bez punktów pomijamy). */
export function tematyZLiczba(tygodnie: Tydzien[], tematy: Temat[]): (Temat & { liczba: number })[] {
  return tematy
    .map((t) => ({
      ...t,
      liczba: tygodnie.reduce((n, w) => n + w.punkty.filter((p) => p.tematy?.includes(t.slug)).length, 0),
    }))
    .filter((t) => t.liczba > 0);
}

/** Slugi użyte w treściach, których nie ma na liście (np. temat usunięty w CMS) — do walidacji w CI. */
export function nieznaneTematy(tygodnie: Tydzien[], tematy: Temat[]): string[] {
  const znane = new Set(tematy.map((t) => t.slug));
  return [...new Set(tygodnie.flatMap((w) => w.punkty.flatMap((p) => p.tematy ?? [])))].filter(
    (s) => !znane.has(s),
  );
}

/** „2026-11-22” → „22.11.2026” */
export const dataKrotka = (d: string) => `${Number(d.slice(8, 10))}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
