// Plik kalendarza (iCalendar, RFC 5545) dla przycisku „Dodaj do kalendarza”. Godziny lokalne parafii → UTC.
import { lokalnyDoUTC } from './czas';

export interface WydarzenieICS {
  uid: string; // stały identyfikator, np. 'wydarzenie-2026-11-11-msza-za-ojczyzne@parafialubiana.pl'
  tytul: string;
  data: string; // RRRR-MM-DD
  godzina?: string; // GG:MM; brak = wydarzenie całodniowe
  czasTrwaniaMin?: number; // domyślnie 60
  miejsce?: string;
  opis?: string;
  url?: string;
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

export function utworzICS(w: WydarzenieICS): string {
  const linie = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Parafia sw. M. M. Kolbego w Lubianie//PL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${w.uid}`,
    `DTSTAMP:${utc(w.znacznikCzasu ?? new Date())}`,
  ];
  if (w.godzina) {
    const start = lokalnyDoUTC(w.data, w.godzina);
    const koniec = new Date(start.getTime() + (w.czasTrwaniaMin ?? 60) * 60_000);
    linie.push(`DTSTART:${utc(start)}`, `DTEND:${utc(koniec)}`);
  } else {
    const nastepny = new Date(`${w.data}T00:00:00Z`);
    nastepny.setUTCDate(nastepny.getUTCDate() + 1);
    linie.push(`DTSTART;VALUE=DATE:${dataICS(w.data)}`, `DTEND;VALUE=DATE:${utc(nastepny).slice(0, 8)}`);
  }
  linie.push(`SUMMARY:${tekst(w.tytul)}`);
  if (w.miejsce) linie.push(`LOCATION:${tekst(w.miejsce)}`);
  if (w.opis) linie.push(`DESCRIPTION:${tekst(w.opis)}`);
  if (w.url) linie.push(`URL:${w.url}`);
  linie.push('END:VEVENT', 'END:VCALENDAR');
  return linie.map(zawin).join('\r\n') + '\r\n';
}
