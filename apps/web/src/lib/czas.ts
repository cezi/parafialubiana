// Daty i godziny parafii zawsze w strefie Europe/Warsaw — niezależnie od strefy serwera budującego (UTC w CI)
// i przeglądarki. Treści w CMS zapisujemy w czasie lokalnym („2026-11-29”, „09:00”), harmonogram powiadomień w UTC.

export const STREFA = 'Europe/Warsaw';

const DATA_DLUGA = new Intl.DateTimeFormat('pl-PL', {
  timeZone: STREFA,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const PRZESUNIECIE = new Intl.DateTimeFormat('en-US', { timeZone: STREFA, timeZoneName: 'longOffset' });

/** „niedziela, 29 listopada 2026” */
export function formatujDate(chwila: Date): string {
  return DATA_DLUGA.format(chwila);
}

/** Przesunięcie strefy Europe/Warsaw względem UTC w minutach dla danej chwili (60 zimą, 120 latem). */
export function przesuniecieMinuty(chwila: Date): number {
  const nazwa = PRZESUNIECIE.formatToParts(chwila).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(nazwa);
  if (!m) return 0;
  const [, znak, hh, mm] = m;
  return (znak === '-' ? -1 : 1) * (Number(hh) * 60 + Number(mm));
}

/**
 * Czas lokalny parafii („2026-11-29”, „09:00”) → chwila UTC.
 * Godzina nieistniejąca (zmiana na czas letni, np. 2:30) przesuwa się o godzinę do przodu.
 */
export function lokalnyDoUTC(data: string, godzina = '00:00'): Date {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  const g = /^(\d{1,2}):(\d{2})$/.exec(godzina);
  if (!d || !g) throw new Error(`Nieprawidłowa data lub godzina: ${data} ${godzina}`);
  const jakUTC = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(g[1]), Number(g[2]));
  // Dwa przybliżenia: przesunięcie zależy od wyniku, którego szukamy.
  const pierwsze = jakUTC - przesuniecieMinuty(new Date(jakUTC)) * 60_000;
  return new Date(jakUTC - przesuniecieMinuty(new Date(pierwsze)) * 60_000);
}

const MIESIAC_KROTKI = new Intl.DateTimeFormat('pl-PL', { timeZone: STREFA, month: 'short' });
const DZIEN_TYGODNIA = new Intl.DateTimeFormat('pl-PL', { timeZone: STREFA, weekday: 'long' });
const DZIEN_MIESIACA = new Intl.DateTimeFormat('pl-PL', { timeZone: STREFA, day: 'numeric' });

// Skróty z prototypu (Intl daje np. „niedz.”, a potrzebujemy dwóch liter).
const SKROT_DNIA: Record<string, string> = {
  poniedziałek: 'PN',
  wtorek: 'WT',
  środa: 'ŚR',
  czwartek: 'CZ',
  piątek: 'PT',
  sobota: 'SO',
  niedziela: 'ND',
};

/** Kafelek daty: { dzien: '11', miesiac: 'LIS', dzienTygodnia: 'ŚR' } — w strefie parafii. */
export function kafelekDaty(chwila: Date): { dzien: string; miesiac: string; dzienTygodnia: string } {
  return {
    dzien: DZIEN_MIESIACA.format(chwila),
    miesiac: MIESIAC_KROTKI.format(chwila).replace('.', '').toLocaleUpperCase('pl-PL').slice(0, 3),
    dzienTygodnia: SKROT_DNIA[DZIEN_TYGODNIA.format(chwila)] ?? '',
  };
}

const DATA_ISO = new Intl.DateTimeFormat('en-CA', {
  timeZone: STREFA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const GODZINA_LOK = new Intl.DateTimeFormat('en-GB', {
  timeZone: STREFA,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Dzisiejsza data w strefie parafii, RRRR-MM-DD (build w CI działa w UTC). */
export const dzisiajLokalnie = (chwila: Date = new Date()): string => DATA_ISO.format(chwila);

/** Bieżąca godzina w strefie parafii, GG:MM. */
export const godzinaLokalnie = (chwila: Date = new Date()): string => GODZINA_LOK.format(chwila);

/** Data przesunięta o n dni (RRRR-MM-DD → RRRR-MM-DD, bez wpływu strefy). */
export function dodajDni(data: string, n: number): string {
  const t = new Date(`${data}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/** Poniedziałek tygodnia, do którego należy data. */
export function poniedzialek(data: string): string {
  const dzien = new Date(`${data}T12:00:00Z`).getUTCDay(); // 0 = niedziela
  return dodajDni(data, dzien === 0 ? -6 : 1 - dzien);
}
