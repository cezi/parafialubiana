// SEO (E2-8): dane strukturalne schema.org (JSON-LD) — kościół na Start, wydarzenia w terminarzu.
import { lokalnyDoUTC } from './czas';
import type { Termin } from './terminarz';

export const NAZWA_PARAFII = 'Parafia św. Maksymiliana Marii Kolbego w Łubianie';
export const OBRAZ_OG = '/og-parafia.jpg'; // 1200×630, scripts/og-obraz.mjs

interface DaneAdresowe {
  ulica: string;
  kod_miasto: string;
  telefon_komorkowy: string;
  telefon_stacjonarny: string;
  email: string;
}

/** „83-407 Łubiana” → kod i miejscowość. */
function rozbijKod(kodMiasto: string) {
  const m = /^(\d{2}-\d{3})\s+(.+)$/.exec(kodMiasto.trim());
  return m ? { postalCode: m[1], addressLocality: m[2] } : { addressLocality: kodMiasto };
}

const telefon = (t: string) => `+48 ${t}`;

export function adres(p: Pick<DaneAdresowe, 'ulica' | 'kod_miasto'>) {
  return {
    '@type': 'PostalAddress',
    streetAddress: p.ulica,
    ...rozbijKod(p.kod_miasto),
    addressCountry: 'PL',
  };
}

/** Kościół parafialny (Start). */
export function daneKosciola(p: DaneAdresowe, site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Church',
    name: NAZWA_PARAFII,
    url: new URL('/', site).href,
    image: new URL(OBRAZ_OG, site).href,
    telephone: [telefon(p.telefon_komorkowy), telefon(p.telefon_stacjonarny)],
    email: p.email,
    address: adres(p),
  };
}

/** Data (cały dzień) albo chwila w UTC (z godziną) — strefa Europe/Warsaw liczona dla konkretnego dnia. */
const chwila = (data: string, godzina?: string) =>
  godzina ? lokalnyDoUTC(data, godzina).toISOString() : data;

/** Wydarzenie z terminarza (szczegóły /terminarz/<id>/) — dla cyklicznych najbliższy termin. */
export function daneWydarzenia(
  t: Pick<Termin, 'tytul' | 'data' | 'godzina' | 'koniecData' | 'koniecGodzina' | 'miejsce' | 'odwolane'>,
  o: {
    url: URL;
    opis?: string | undefined;
    odwolaneCale?: boolean;
    parafia: Pick<DaneAdresowe, 'ulica' | 'kod_miasto'>;
  },
) {
  const koniecData = t.koniecData ?? (t.koniecGodzina ? t.data : undefined);
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: t.tytul,
    url: o.url.href,
    startDate: chwila(t.data, t.godzina),
    ...(koniecData
      ? { endDate: chwila(koniecData, t.koniecGodzina ?? (t.koniecData ? undefined : t.godzina)) }
      : {}),
    eventStatus: `https://schema.org/${o.odwolaneCale || t.odwolane ? 'EventCancelled' : 'EventScheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: t.miejsce ?? 'kościół parafialny',
      address: adres(o.parafia),
    },
    organizer: { '@type': 'Organization', name: NAZWA_PARAFII, url: new URL('/', o.url).href },
    ...(o.opis ? { description: o.opis } : {}),
  };
}

/** JSON do <script type="application/ld+json"> — bez „<”, żeby treść z panelu nie zamknęła znacznika. */
export const jsonLd = (dane: object) => JSON.stringify(dane).replace(/</g, '\\u003c');
