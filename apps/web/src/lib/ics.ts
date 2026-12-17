// Pliki kalendarza (iCalendar, RFC 5545) dla „Dodaj do kalendarza” i subskrypcji terminarza.
// Godziny lokalne parafii → UTC (osobno dla każdego terminu, więc zmiana czasu letniego/zimowego jest uwzględniona).
import { lokalnyDoUTC } from './czas';

export interface WydarzenieICS {
  uid: string; // stały identyfikator, np. 'wydarzenie-2026-11-11-msza-za-ojczyzne@parafialubiana.pl'
  tytul: string;
  data: string; // RRRR-MM-DD
  godzina?: string; // GG:MM; brak = wydarzenie całodniowe
  koniec?: { data: string; godzina?: string }; // brak = 60 min (lub jeden dzień dla całodniowych)
  czasTrwaniaMin?: number; // domyślnie 60, gdy brak końca
  miejsce?: string;
  opis?: string;
  url?: string;
  odwolane?: boolean; // STATUS:CANCELLED — kalendarze usuwają lub przekreślają wpis
}

export interface OpcjeICS {
  nazwa?: string; // nazwa kalendarza przy subskrypcji
  znacznikCzasu?: Date; // DTSTAMP (domyślnie teraz) — parametr dla powtarzalnych testów
}

/** Escapowanie wartości tekstowych (RFC 5545, 3.3.11): \ ; , i nowe linie. */
function tekst(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

const utc = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const dataICS = (d: string) => d.replace(/-/g, '');

function nastepnyDzien(data: string): string {
  const t = new Date(`${data}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

/** Łamanie linii po 75 bajtach UTF-8 (nie znakach) — wymóg RFC 5545, ważny przy polskich literach. */
function zawin(linia: string): string {
  const enc = new TextEncoder();
  const czesci: string[] = [];
  let biezaca = '';
  for (const znak of linia) {
    const limit = czesci.length === 0 ? 75 : 74; // linie kontynuacji zaczynają się spacją
    if (enc.encode(biezaca + znak).length > limit) {
      czesci.push(biezaca);
      biezaca = znak;
    } else biezaca += znak;
  }
  czesci.push(biezaca);
  return czesci.join('\r\n ');
}

function vevent(w: WydarzenieICS, dtstamp: string): string[] {
  const linie = ['BEGIN:VEVENT', `UID:${w.uid}`, `DTSTAMP:${dtstamp}`];
  if (w.godzina) {
    const start = lokalnyDoUTC(w.data, w.godzina);
    const koniec = w.koniec
      ? lokalnyDoUTC(w.koniec.data, w.koniec.godzina ?? '23:59')
      : new Date(start.getTime() + (w.czasTrwaniaMin ?? 60) * 60_000);
    linie.push(`DTSTART:${utc(start)}`, `DTEND:${utc(koniec > start ? koniec : start)}`);
  } else {
    // Całodniowe: DTEND to dzień PO ostatnim dniu (wyłącznie).
    linie.push(
      `DTSTART;VALUE=DATE:${dataICS(w.data)}`,
      `DTEND;VALUE=DATE:${dataICS(nastepnyDzien(w.koniec?.data ?? w.data))}`,
    );
  }
  linie.push(`SUMMARY:${tekst(w.odwolane ? `ODWOŁANE: ${w.tytul}` : w.tytul)}`);
  if (w.miejsce) linie.push(`LOCATION:${tekst(w.miejsce)}`);
  if (w.opis) linie.push(`DESCRIPTION:${tekst(w.opis)}`);
  if (w.url) linie.push(`URL:${w.url}`);
  linie.push(`STATUS:${w.odwolane ? 'CANCELLED' : 'CONFIRMED'}`, 'END:VEVENT');
  return linie;
}

/** Plik .ics z jednym lub wieloma wydarzeniami. */
export function utworzICS(wydarzenia: WydarzenieICS | WydarzenieICS[], opcje: OpcjeICS = {}): string {
  const dtstamp = utc(opcje.znacznikCzasu ?? new Date());
  const linie = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Parafia sw. M. M. Kolbego w Lubianie//PL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...(opcje.nazwa ? [`X-WR-CALNAME:${tekst(opcje.nazwa)}`, 'X-WR-TIMEZONE:Europe/Warsaw'] : []),
    ...[wydarzenia].flat().flatMap((w) => vevent(w, dtstamp)),
    'END:VCALENDAR',
  ];
  return linie.map(zawin).join('\r\n') + '\r\n';
}
