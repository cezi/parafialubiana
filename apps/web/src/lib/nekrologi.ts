// Nekrologi (E2-6, zasady parafii z 25.11): widoczne 7 dni, bez zdjęcia; publikacja, chyba że rodzina sobie nie życzy.
import { dodajDni } from './czas';
import { dzienSlownie } from './terminarz';

export interface Nekrolog {
  id: string;
  imie_nazwisko: string;
  wiek?: number | undefined;
  data_smierci: string;
  pogrzeb: { data: string; godzina: string; miejsce: string };
  rozaniec?: { data: string; godzina: string; miejsce?: string | undefined } | undefined;
  miejsce_pochowku?: string | undefined;
}

const pozniejsza = (a: string, b: string) => (a > b ? a : b);

/**
 * Ostatni dzień widoczności: 7 dni od śmierci (D-17/E2-6), ale nigdy przed dniem po pogrzebie —
 * nekrolog nie może zniknąć, zanim minie pogrzeb (np. gdy pogrzeb jest 8–10 dni po śmierci).
 */
export function widocznyDo(n: Pick<Nekrolog, 'data_smierci' | 'pogrzeb'>): string {
  return pozniejsza(dodajDni(n.data_smierci, 7), dodajDni(n.pogrzeb.data, 1));
}

/** Nekrologi widoczne danego dnia, najbliższy pogrzeb najpierw. */
export function aktualneNekrologi<T extends Pick<Nekrolog, 'data_smierci' | 'pogrzeb'>>(
  lista: T[],
  dzis: string,
): T[] {
  return lista
    .filter((n) => n.data_smierci <= dzis && dzis <= widocznyDo(n))
    .sort((a, b) => (a.pogrzeb.data + a.pogrzeb.godzina).localeCompare(b.pogrzeb.data + b.pogrzeb.godzina));
}

/** „w wieku 84 lat”, „w wieku 1 roku”; brak wieku → pusty tekst. */
export function opisWieku(wiek: number | undefined): string {
  if (wiek === undefined) return '';
  if (wiek === 0) return 'w wieku niespełna roku';
  return `w wieku ${wiek} ${wiek === 1 ? 'roku' : 'lat'}`;
}

const godz = (g: string) => g.padStart(5, '0').replace(/^0(?=\d:)/, '');

/** „poniedziałek, 14 grudnia, godz. 11:00” */
export const opisTerminu = (t: { data: string; godzina: string }) =>
  `${dzienSlownie(t.data)}, godz. ${godz(t.godzina)}`;

/** „zm. 10 grudnia 2026 r., w wieku 84 lat” */
export function opisSmierci(n: Pick<Nekrolog, 'data_smierci' | 'wiek'>): string {
  const [r, m, d] = n.data_smierci.split('-').map(Number);
  const data = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(r!, m! - 1, d!)),
  );
  return [`zm. ${data} ${r} r.`, opisWieku(n.wiek)].filter(Boolean).join(', ');
}
