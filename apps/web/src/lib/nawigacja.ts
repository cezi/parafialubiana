// Struktura nawigacji — jedno źródło dla paska zakładek (telefon), nawigacji (komputer), strony „Parafia” i stopki.
// Adresy: dawne adresy WordPress tam, gdzie istniały (docs/migracja/inwentaryzacja-tresci.md).

export type IkonaNazwa = 'start' | 'ogloszenia' | 'intencje' | 'terminarz' | 'parafia';

export interface Pozycja {
  etykieta: string;
  href: string;
  ikona?: IkonaNazwa;
  opis?: string; // podpis na stronie „Parafia”
}

export const START: Pozycja = { etykieta: 'Start', href: '/', ikona: 'start' };
export const OGLOSZENIA: Pozycja = { etykieta: 'Ogłoszenia', href: '/ogloszenia/', ikona: 'ogloszenia' };
export const INTENCJE: Pozycja = { etykieta: 'Intencje', href: '/intencje-mszalne/', ikona: 'intencje' };
export const TERMINARZ: Pozycja = { etykieta: 'Terminarz', href: '/terminarz/', ikona: 'terminarz' };
export const PARAFIA_HUB: Pozycja = { etykieta: 'Parafia', href: '/parafia/', ikona: 'parafia' };
export const NABOZENSTWA: Pozycja = { etykieta: 'Msze i nabożeństwa', href: '/nabozenstwa/' };
export const KANCELARIA: Pozycja = { etykieta: 'Kancelaria i kontakt', href: '/kancelaria-parafialna/' };
export const OCHRONA_DZIECI: Pozycja = {
  etykieta: 'Ochrona dzieci i młodzieży',
  href: '/ochrona-dzieci-i-mlodziezy/',
};
export const POLITYKA_PRYWATNOSCI: Pozycja = {
  etykieta: 'Polityka prywatności',
  href: '/polityka-prywatnosci/',
};

/** Dolny pasek zakładek na telefonie (prototyp: 5 pozycji). */
export const ZAKLADKI: Pozycja[] = [START, OGLOSZENIA, INTENCJE, TERMINARZ, PARAFIA_HUB];

/** Nawigacja na komputerze. */
export const MENU_GLOWNE: Pozycja[] = [
  START,
  OGLOSZENIA,
  INTENCJE,
  NABOZENSTWA,
  TERMINARZ,
  KANCELARIA,
  PARAFIA_HUB,
];

/** Podstrony działu „Parafia” (strona /parafia/). */
export const DZIAL_PARAFIA: Pozycja[] = [
  { ...KANCELARIA, opis: 'Godziny, telefony, adres, konto parafii' },
  { ...NABOZENSTWA, opis: 'Porządek Mszy, nabożeństwa, sakramenty' },
  {
    etykieta: 'Duszpasterstwo i grupy',
    href: '/duszpasterstwo/',
    opis: '„Otwarte Drzwi”, Żywy Różaniec, ministranci…',
  },
  { etykieta: 'Duszpasterze', href: '/duszpasterze/', opis: 'Proboszcz i proboszczowie parafii' },
  {
    etykieta: 'Historia parafii',
    href: '/historia-parafii/',
    opis: 'Od domowej kaplicy do konsekracji kościoła',
  },
  { etykieta: 'Kronika parafii', href: '/kronika/', opis: 'Z życia parafii' },
  { etykieta: 'Biuletyn „Lubianô”', href: '/biuletyn/', opis: 'Parafialne pismo — numery do pobrania' },
  { etykieta: 'Aplikacja parafii', href: '/aplikacja/', opis: 'Jak dodać stronę parafii do ekranu telefonu' },
  { etykieta: 'Nekrologi', href: '/nekrologi/', opis: 'Zmarli parafianie, terminy pogrzebów' },
  { etykieta: 'Nasz Cmentarz', href: '/cmentarz/', opis: 'Wyszukiwarka grobów, regulamin' },
  { ...OCHRONA_DZIECI, opis: 'Osoba zaufana, telefony zaufania, dokumenty' },
];

/** Linki w stopce. */
export const STOPKA_LINKI: Pozycja[] = [
  { etykieta: 'Nasz Cmentarz', href: '/cmentarz/' },
  OCHRONA_DZIECI,
  POLITYKA_PRYWATNOSCI,
];

/**
 * Adres aktywnej pozycji w danym menu (dokładnie jedna albo żadna).
 * Najpierw najdłuższe dopasowanie bezpośrednie (np. /ogloszenia/2026-11-29/ → Ogłoszenia),
 * potem dział „Parafia” dla jego podstron, których nie ma w tym menu (np. /cmentarz/ → Parafia).
 */
export function aktywnaWMenu(menu: Pozycja[], sciezka: string): string | undefined {
  if (sciezka === '/') return menu.some((p) => p.href === '/') ? '/' : undefined;
  const bezposrednia = menu
    .filter((p) => p.href !== '/' && sciezka.startsWith(p.href))
    .sort((x, y) => y.href.length - x.href.length)[0];
  if (bezposrednia) return bezposrednia.href;
  const wDziale = DZIAL_PARAFIA.some((p) => sciezka.startsWith(p.href));
  return wDziale && menu.some((p) => p.href === PARAFIA_HUB.href) ? PARAFIA_HUB.href : undefined;
}

/** Wszystkie adresy z nawigacji (bez powtórzeń) — do testów i stron „w przygotowaniu”. */
export function wszystkieAdresy(): string[] {
  return [...new Set([...ZAKLADKI, ...MENU_GLOWNE, ...DZIAL_PARAFIA, ...STOPKA_LINKI].map((p) => p.href))];
}

/** Etykieta strony o danym adresie (pierwsza znaleziona w nawigacji). */
export function etykietaDla(href: string): string | undefined {
  return [...MENU_GLOWNE, ...DZIAL_PARAFIA, ...STOPKA_LINKI].find((p) => p.href === href)?.etykieta;
}
