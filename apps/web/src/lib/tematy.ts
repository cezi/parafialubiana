// Tematy ogłoszeń (D-15, wariant A; E2-11): punkty ogłoszeń przechowują stały identyfikator tematu (UUID z panelu),
// adres strony tematu /ogloszenia/temat/<slug>/ powstaje z nazwy.

export interface Temat {
  id: string;
  nazwa: string;
  slug: string;
}

export interface Punkt {
  tresc: string;
  tematy?: string[]; // identyfikatory tematów
}

export interface Tydzien {
  data: string; // RRRR-MM-DD
  tytul: string;
  punkty: Punkt[];
}

const POLSKIE: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
};

/** „Msze i nabożeństwa” → „msze-i-nabozenstwa” */
export function slugTematu(nazwa: string): string {
  return (
    nazwa
      .toLocaleLowerCase('pl-PL')
      .replace(/[ąćęłńóśźż]/g, (z) => POLSKIE[z]!)
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'temat'
  );
}

/** Lista tematów z ustawień → tematy z unikatowymi adresami. */
export function tematyZUstawien(lista: { id: string; nazwa: string }[]): Temat[] {
  const uzyte = new Set<string>();
  return lista.map(({ id, nazwa }) => {
    let slug = slugTematu(nazwa);
    for (let i = 2; uzyte.has(slug); i++) slug = `${slugTematu(nazwa)}-${i}`;
    uzyte.add(slug);
    return { id, nazwa, slug };
  });
}

export interface WpisTematu {
  tydzien: Tydzien;
  punkty: { numer: number; punkt: Punkt }[]; // numer — jak w pełnych ogłoszeniach
}

/** Punkty z danym tematem, pogrupowane po tygodniach (najnowsze najpierw), z numeracją z pełnych ogłoszeń. */
export function punktyTematu(tygodnie: Tydzien[], id: string): WpisTematu[] {
  return [...tygodnie]
    .sort((a, b) => b.data.localeCompare(a.data))
    .map((tydzien) => ({
      tydzien,
      punkty: tydzien.punkty
        .map((punkt, i) => ({ numer: i + 1, punkt }))
        .filter(({ punkt }) => punkt.tematy?.includes(id)),
    }))
    .filter((w) => w.punkty.length > 0);
}

/** Tematy z liczbą punktów — do filtrów (tematy bez punktów pomijamy). */
export function tematyZLiczba(tygodnie: Tydzien[], tematy: Temat[]): (Temat & { liczba: number })[] {
  return tematy
    .map((t) => ({
      ...t,
      liczba: tygodnie.reduce((n, w) => n + w.punkty.filter((p) => p.tematy?.includes(t.id)).length, 0),
    }))
    .filter((t) => t.liczba > 0);
}

/** Identyfikatory użyte w ogłoszeniach, których nie ma na liście (temat usunięty w panelu) — ostrzeżenie przy budowaniu. */
export function nieznaneTematy(tygodnie: Tydzien[], tematy: Temat[]): string[] {
  const znane = new Set(tematy.map((t) => t.id));
  return [...new Set(tygodnie.flatMap((w) => w.punkty.flatMap((p) => p.tematy ?? [])))].filter(
    (s) => !znane.has(s),
  );
}

/** „2026-11-22” → „22.11.2026” */
export const dataKrotka = (d: string) => `${Number(d.slice(8, 10))}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
