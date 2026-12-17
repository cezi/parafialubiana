// Terminarz (E2-4): rozwijanie wydarzeń cyklicznych w konkretne terminy, siatka miesiąca, ICS.
// Wszystko na datach lokalnych parafii (RRRR-MM-DD) — bez zależności od strefy serwera.
import { dodajDni } from './czas';
import type { WydarzenieICS } from './ics';

export type Cyklicznosc = 'brak' | 'co-tydzien' | 'co-miesiac';

/** Dane wydarzenia z panelu (podzbiór schematu `wydarzenia`). */
export interface Wydarzenie {
  tytul: string;
  data: string;
  godzina?: string | undefined;
  koniec_data?: string | undefined;
  koniec_godzina?: string | undefined;
  miejsce?: string | undefined;
  status: 'planowane' | 'odwolane';
  cyklicznosc: Cyklicznosc;
  cyklicznosc_do?: string | undefined;
  odwolane_terminy?: string[] | undefined;
}

export interface WpisWydarzenia {
  id: string; // nazwa pliku = adres /terminarz/<id>/
  dane: Wydarzenie;
  opis?: string | undefined; // treść (markdown)
}

/** Jeden konkretny termin wydarzenia (dla cyklicznych — jedno z powtórzeń). */
export interface Termin {
  id: string;
  tytul: string;
  data: string;
  godzina?: string | undefined;
  koniecData?: string | undefined; // dla wielodniowych
  koniecGodzina?: string | undefined;
  miejsce?: string | undefined;
  odwolane: boolean;
  cykliczne: boolean;
}

// ---------- Daty ----------
const dzienTygodnia = (data: string) => new Date(`${data}T12:00:00Z`).getUTCDay(); // 0 = niedziela
const dniWMiesiacu = (rok: number, miesiac: number) => new Date(Date.UTC(rok, miesiac, 0)).getUTCDate();
const rrrrmmdd = (rok: number, miesiac: number, dzien: number) =>
  `${rok}-${String(miesiac).padStart(2, '0')}-${String(dzien).padStart(2, '0')}`;

/** Który to dzień tygodnia w miesiącu: 2026-12-13 (niedziela) → 2 („II niedziela”). */
export const ktoryWMiesiacu = (data: string) => Math.ceil(Number(data.slice(8, 10)) / 7);

/** n-ty dany dzień tygodnia w miesiącu (n = 1…5); undefined, gdy miesiąc go nie ma (np. V niedziela). */
export function nTyDzienTygodnia(rok: number, miesiac: number, dzien: number, n: number): string | undefined {
  const pierwszy = new Date(Date.UTC(rok, miesiac - 1, 1)).getUTCDay();
  const dzienMiesiaca = 1 + ((dzien - pierwszy + 7) % 7) + (n - 1) * 7;
  return dzienMiesiaca <= dniWMiesiacu(rok, miesiac) ? rrrrmmdd(rok, miesiac, dzienMiesiaca) : undefined;
}

const RZYMSKIE = ['I', 'II', 'III', 'IV', 'V'];
const DNI_DOPELNIACZ = ['niedzielę', 'poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę'];
const DNI_MIANOWNIK = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];

/** Opis powtarzania dla ludzi: „co tydzień w niedzielę”, „w każdą II niedzielę miesiąca”. */
export function opisCyklicznosci(w: Pick<Wydarzenie, 'data' | 'cyklicznosc'>): string | undefined {
  const d = dzienTygodnia(w.data);
  if (w.cyklicznosc === 'co-tydzien') return `co tydzień w ${DNI_DOPELNIACZ[d]}`;
  if (w.cyklicznosc === 'co-miesiac')
    return `${RZYMSKIE[ktoryWMiesiacu(w.data) - 1]} ${DNI_MIANOWNIK[d]} miesiąca`;
  return undefined;
}

/** Daty wszystkich powtórzeń (z pierwszą), do `cyklicznosc_do` włącznie. */
export function datyPowtorzen(w: Pick<Wydarzenie, 'data' | 'cyklicznosc' | 'cyklicznosc_do'>): string[] {
  if (w.cyklicznosc === 'brak' || !w.cyklicznosc_do) return [w.data];
  const daty: string[] = [];
  if (w.cyklicznosc === 'co-tydzien') {
    for (let d = w.data; d <= w.cyklicznosc_do; d = dodajDni(d, 7)) daty.push(d);
    return daty;
  }
  const n = ktoryWMiesiacu(w.data);
  const dzien = dzienTygodnia(w.data);
  let rok = Number(w.data.slice(0, 4));
  let miesiac = Number(w.data.slice(5, 7));
  for (;;) {
    const d = nTyDzienTygodnia(rok, miesiac, dzien, n);
    if (d && d > w.cyklicznosc_do) break;
    if (d) daty.push(d);
    if (++miesiac > 12) [rok, miesiac] = [rok + 1, 1];
    if (rrrrmmdd(rok, miesiac, 1) > w.cyklicznosc_do) break;
  }
  return daty;
}

const roznicaDni = (od: string, do_: string) =>
  Math.round((Date.parse(`${do_}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000);

/** Konkretne terminy wydarzenia; odwołane całe wydarzenie lub pojedyncze terminy są oznaczone, nie usuwane. */
export function terminy({ id, dane: w }: WpisWydarzenia): Termin[] {
  const dlugosc = w.koniec_data ? roznicaDni(w.data, w.koniec_data) : 0;
  const odwolaneTerminy = new Set(w.odwolane_terminy ?? []);
  return datyPowtorzen(w).map((data) => ({
    id,
    tytul: w.tytul,
    data,
    godzina: w.godzina,
    koniecData: dlugosc > 0 ? dodajDni(data, dlugosc) : undefined,
    koniecGodzina: w.koniec_godzina,
    miejsce: w.miejsce,
    odwolane: w.status === 'odwolane' || odwolaneTerminy.has(data),
    cykliczne: w.cyklicznosc !== 'brak',
  }));
}

const klucz = (t: Termin) => `${t.data} ${(t.godzina ?? '').padStart(5, '0')} ${t.tytul}`;

/** Terminy wszystkich wydarzeń w przedziale dat [od, do] (wielodniowe — gdy zachodzą na przedział), chronologicznie. */
export function terminyWPrzedziale(wpisy: WpisWydarzenia[], od: string, do_: string): Termin[] {
  return wpisy
    .flatMap(terminy)
    .filter((t) => t.data <= do_ && (t.koniecData ?? t.data) >= od)
    .sort((a, b) => klucz(a).localeCompare(klucz(b)));
}

/** Czy termin trwa w danym dniu (wielodniowe — każdy dzień). */
export const trwaW = (t: Termin, data: string) => t.data <= data && (t.koniecData ?? t.data) >= data;

// ---------- Miesiąc ----------
const MIESIAC_ROK = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** „Grudzień 2026” dla „2026-12”. */
export function nazwaMiesiaca(rrrrmm: string): string {
  const t = MIESIAC_ROK.format(new Date(`${rrrrmm}-15T12:00:00Z`));
  return t.charAt(0).toLocaleUpperCase('pl-PL') + t.slice(1);
}

/** Miesiąc przesunięty o n: („2026-12”, 1) → „2027-01”. */
export function dodajMiesiace(rrrrmm: string, n: number): string {
  const t = new Date(`${rrrrmm}-01T12:00:00Z`);
  t.setUTCMonth(t.getUTCMonth() + n);
  return t.toISOString().slice(0, 7);
}

/**
 * Miesiące terminarza ze stronami: od bieżącego do ostatniego z wydarzeniami — co najmniej 3, najwyżej 13
 * (powtarzanie „do końca roku” nie tworzy setek pustych stron). Minionych miesięcy nie archiwizujemy.
 */
export function miesiaceTerminarza(dzis: string, wszystkie: Termin[]): string[] {
  const biezacy = dzis.slice(0, 7);
  const ostatni = wszystkie.reduce(
    (m, t) => ((t.koniecData ?? t.data).slice(0, 7) > m ? (t.koniecData ?? t.data).slice(0, 7) : m),
    biezacy,
  );
  const miesiace = [biezacy];
  while (miesiace.length < 13) {
    const nastepny = dodajMiesiace(miesiace.at(-1)!, 1);
    if (miesiace.length >= 3 && nastepny > ostatni) break;
    miesiace.push(nastepny);
  }
  return miesiace;
}

/** Siatka miesiąca od poniedziałku: tygodnie po 7 pól, `null` = dzień spoza miesiąca. */
export function siatkaMiesiaca(rrrrmm: string): (string | null)[][] {
  const [rok, miesiac] = rrrrmm.split('-').map(Number) as [number, number];
  const pierwszy = `${rrrrmm}-01`;
  const przesuniecie = (dzienTygodnia(pierwszy) + 6) % 7; // poniedziałek = 0
  const pola: (string | null)[] = Array.from({ length: przesuniecie }, () => null);
  for (let d = 1; d <= dniWMiesiacu(rok, miesiac); d++) pola.push(rrrrmmdd(rok, miesiac, d));
  while (pola.length % 7) pola.push(null);
  return Array.from({ length: pola.length / 7 }, (_, i) => pola.slice(i * 7, i * 7 + 7));
}

// ---------- Prezentacja ----------
const DZIEN_SLOWNIE = new Intl.DateTimeFormat('pl-PL', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** „poniedziałek, 14 grudnia” (bez roku) — dla terminów. */
export const dzienSlownie = (data: string) => DZIEN_SLOWNIE.format(new Date(`${data}T12:00:00Z`));

const godz = (g: string) => g.replace(/^0(?=\d:)/, '');

/** „18:00”, „18:00–19:30”, „do 20 grudnia”, „cały dzień”. */
export function opisGodziny(t: Pick<Termin, 'godzina' | 'koniecGodzina' | 'koniecData'>): string {
  const czesci: string[] = [];
  if (t.godzina)
    czesci.push(
      t.koniecGodzina && !t.koniecData ? `${godz(t.godzina)}–${godz(t.koniecGodzina)}` : godz(t.godzina),
    );
  if (t.koniecData) czesci.push(`do ${dzienSlownie(t.koniecData).replace(/^[^,]+, /, '')}`);
  return czesci.join(', ') || 'cały dzień';
}

// ---------- ICS ----------
const DOMENA = 'parafialubiana.pl';

/** Termin → wydarzenie kalendarza (UID stały dla danego powtórzenia, żeby aktualizacje podmieniały wpis). */
export function doICS(t: Termin, opcje: { url?: string; opis?: string } = {}): WydarzenieICS {
  return {
    uid: `${t.id}${t.cykliczne ? `-${t.data}` : ''}@${DOMENA}`,
    tytul: t.tytul,
    data: t.data,
    ...(t.godzina ? { godzina: t.godzina } : {}),
    ...(t.koniecData || t.koniecGodzina
      ? { koniec: { data: t.koniecData ?? t.data, ...(t.koniecGodzina ? { godzina: t.koniecGodzina } : {}) } }
      : {}),
    ...(t.miejsce ? { miejsce: t.miejsce } : {}),
    ...(opcje.opis ? { opis: opcje.opis } : {}),
    ...(opcje.url ? { url: opcje.url } : {}),
    ...(t.odwolane ? { odwolane: true } : {}),
  };
}
