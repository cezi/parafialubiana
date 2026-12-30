// Dostęp do treści z panelu (kolekcje Astro) — jedno miejsce dla stron i komponentów.
// „Dziś” liczy się przy budowaniu w strefie parafii; strona przebudowuje się co noc (deploy.yml).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { getCollection, getEntry } from 'astro:content';
import { infoWebp } from '../../scripts/zdjecia-kontrola.mjs';
import { dodajDni, dzisiajLokalnie, godzinaLokalnie, poniedzialek } from './czas';
import { aktualneNekrologi, type Nekrolog } from './nekrologi';
import { nieznaneTematy, tematyZUstawien, type Temat, type Tydzien } from './tematy';

function brak(plik: string): never {
  throw new Error(`Brak pliku ustawień: src/content/ustawienia/${plik}.yml`);
}

const doHref = (numer: string) => `tel:+48${numer.replace(/\D/g, '').replace(/^48(?=\d{9}$)/, '')}`;

/** Dane parafii z ustawień, z gotowymi linkami tel:. */
export async function daneParafii() {
  const p = (await getEntry('parafia', 'parafia'))?.data ?? brak('parafia');
  return {
    ...p,
    telefonKomorkowy: { wyswietlany: p.telefon_komorkowy, href: doHref(p.telefon_komorkowy) },
    telefonStacjonarny: { wyswietlany: p.telefon_stacjonarny, href: doHref(p.telefon_stacjonarny) },
  };
}
export type DaneParafii = Awaited<ReturnType<typeof daneParafii>>;

export const godzinyMszy = async () => (await getEntry('msze', 'msze'))?.data ?? brak('msze');
export const nabozenstwa = async () =>
  (await getEntry('nabozenstwa', 'nabozenstwa'))?.data ?? brak('nabozenstwa');

// ---------- Ogłoszenia i tematy ----------
export async function tematy(): Promise<Temat[]> {
  return tematyZUstawien(((await getEntry('tematy', 'tematy'))?.data ?? brak('tematy')).tematy);
}

/** Opublikowane ogłoszenia, najnowsze najpierw. Ostrzega przy budowaniu o tematach usuniętych z listy. */
export async function ogloszenia(): Promise<(Tydzien & { wyroznione: boolean })[]> {
  const wpisy = (await getCollection('ogloszenia', (e) => e.data.opublikowane))
    .map((e) => e.data)
    .sort((a, b) => b.data.localeCompare(a.data));
  const nieznane = nieznaneTematy(wpisy, await tematy());
  if (nieznane.length) console.warn(`[ogłoszenia] Tematy spoza listy (pominięte): ${nieznane.join(', ')}`);
  return wpisy;
}

// ---------- Intencje (D-16: bieżący i następny tydzień) ----------
export interface MszaZIntencja {
  data: string;
  godzina: string;
  swieto?: string | undefined;
  miejsce?: string | undefined;
  intencje: string[];
  uwaga?: string | undefined;
}

const godzinaPelna = (g: string) => g.padStart(5, '0');

/** Tygodnie intencji widoczne na stronie: bieżący i następny (D-16). */
export async function tygodnieIntencji(dzis = dzisiajLokalnie()) {
  const od = poniedzialek(dzis);
  const widoczne = new Set([od, dodajDni(od, 7)]);
  return (await getCollection('intencje'))
    .map((e) => e.data)
    .filter((t) => widoczne.has(t.tydzien_od))
    .sort((a, b) => a.tydzien_od.localeCompare(b.tydzien_od));
}

/** Kolejne Msze z intencjami od danej chwili (do pokazania „najbliższej Mszy”). */
export async function nadchodzaceMsze(chwila = new Date()): Promise<MszaZIntencja[]> {
  const dzis = dzisiajLokalnie(chwila);
  const teraz = godzinaLokalnie(chwila);
  return (await tygodnieIntencji(dzis))
    .flatMap((t) =>
      t.dni.flatMap((d) =>
        d.msze.map((m) => ({ data: d.data, swieto: d.swieto, ...m, godzina: godzinaPelna(m.godzina) })),
      ),
    )
    .filter((m) => m.data > dzis || (m.data === dzis && m.godzina >= teraz))
    .sort((a, b) => (a.data + a.godzina).localeCompare(b.data + b.godzina));
}

// ---------- Terminarz (E2-4) ----------
/** Wszystkie wydarzenia z panelu (z treścią i grafiką); adres szczegółów: /terminarz/<id>/. */
export async function wydarzenia() {
  return (await getCollection('wydarzenia')).map((e) => ({ id: e.id, dane: e.data, opis: e.body }));
}

// ---------- Nekrologi (E2-6) ----------
/** Nekrologi widoczne dziś (7 dni od śmierci, nie przed dniem po pogrzebie) — lib/nekrologi.ts. */
export async function nekrologiAktualne(dzis = dzisiajLokalnie()): Promise<Nekrolog[]> {
  const lista = (await getCollection('nekrologi')).map((e) => ({ id: e.id, ...e.data }));
  return aktualneNekrologi(lista, dzis);
}

// ---------- Kronika (E2-9) ----------
export interface ZdjecieKroniki {
  plik: string;
  opis?: string | undefined;
  szer?: number | undefined; // z pliku (WebP) — atrybuty width/height bez „skakania” strony
  wys?: number | undefined;
}

function wymiary(plik: string) {
  const sciezka = `public${plik}`;
  if (!existsSync(sciezka)) return {};
  const info = infoWebp(readFileSync(sciezka));
  return info ? { szer: info.szer, wys: info.wys } : {};
}

/** Wpisy Kroniki, najnowsze najpierw; adres: /kronika/<id>/. */
export async function kronika() {
  return (await getCollection('kronika'))
    .map((e) => ({
      id: e.id,
      tytul: e.data.tytul,
      data: e.data.data,
      zdjecia: (e.data.zdjecia as { plik: string; opis?: string | undefined }[]).map((z): ZdjecieKroniki => ({
        ...z,
        ...wymiary(z.plik),
      })),
      tresc: e.body ?? '',
    }))
    .sort((a, b) => b.data.localeCompare(a.data) || a.tytul.localeCompare(b.tytul, 'pl'));
}

// ---------- Biuletyn „Lubianô” ----------
/** Strona numeru do czytania w aplikacji — obraz i tekst z PDF (robi je scripts/biuletyn-automat.py). */
export interface StronaBiuletynu {
  obraz: string;
  szer: number;
  wys: number;
  tekst: string[];
}

function stronyBiuletynu(id: string): StronaBiuletynu[] {
  const plik = `src/data/biuletyn/${id}.json`;
  if (!existsSync(plik)) return []; // automat jeszcze nie skończył — strona numeru pokaże sam PDF
  return (JSON.parse(readFileSync(plik, 'utf-8')) as { strony: StronaBiuletynu[] }).strony;
}

/** Numery biuletynu, najnowszy pierwszy; z rozmiarem PDF, wymiarami okładki (WebP) i stronami do czytania. */
export async function biuletyny() {
  return (await getCollection('biuletyn'))
    .map((e) => {
      const pdf = `public${e.data.pdf}`;
      const okladka = e.data.okladka as string | undefined;
      return {
        id: e.id,
        ...e.data,
        okladka,
        rozmiarPdf: existsSync(pdf) ? statSync(pdf).size : undefined,
        okladkaWymiary: okladka ? wymiary(okladka) : {},
        strony: stronyBiuletynu(e.id),
        /** Nazwa pliku przy pobieraniu, np. „Lubiano-nr-2-grudzien-2026.pdf”. */
        nazwaPdf: `Lubiano-${e.id.replace(/^\d{4}-\d{2}-\d{2}-/, '')}.pdf`,
      };
    })
    .sort((a, b) => b.data.localeCompare(a.data));
}

/** „3,5 MB” — rozmiar pliku do opisu linku. */
export const opisRozmiaru = (bajty: number | undefined) =>
  bajty === undefined
    ? ''
    : `${(bajty / 1_000_000).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} MB`;

// ---------- Strony stałe, grupy, duszpasterze, cmentarz (E2-5) ----------
/** Strona stała z panelu (src/content/strony/<id>.md) — z treścią i dokumentami do pobrania. */
export async function strona(id: string) {
  const e = await getEntry('strony', id);
  if (!e) throw new Error(`Brak strony stałej: src/content/strony/${id}.md`);
  return { ...e.data, tresc: e.body ?? '' };
}

/** Aktywne grupy parafialne w kolejności z panelu. */
export async function grupy() {
  return (await getCollection('grupy', (e) => e.data.aktywna))
    .map((e) => ({ id: e.id, ...e.data, opis: e.body?.trim() ?? '' }))
    .sort((a, b) => a.kolejnosc - b.kolejnosc || a.nazwa.localeCompare(b.nazwa, 'pl'));
}

export const duszpasterze = async () =>
  (await getEntry('duszpasterze', 'duszpasterze'))?.data ?? brak('duszpasterze');
export const cmentarz = async () => (await getEntry('cmentarz', 'cmentarz'))?.data ?? brak('cmentarz');
