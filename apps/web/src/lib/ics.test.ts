import { describe, expect, it } from 'vitest';
import { utworzICS } from './ics';

const STAMP = { znacznikCzasu: new Date('2026-11-01T12:00:00Z') };

describe('utworzICS', () => {
  it('wydarzenie z godziną: czas lokalny → UTC (zima), domyślnie 60 min', () => {
    const ics = utworzICS(
      { uid: 'a@parafialubiana.pl', tytul: 'Msza za Ojczyznę', data: '2026-11-11', godzina: '10:00' },
      STAMP,
    );
    expect(ics).toContain('DTSTART:20261111T090000Z\r\n');
    expect(ics).toContain('DTEND:20261111T100000Z\r\n');
    expect(ics).toContain('DTSTAMP:20261101T120000Z\r\n');
    expect(ics).toContain('STATUS:CONFIRMED\r\n');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('wydarzenie latem: 10:00 = 08:00 UTC', () => {
    const ics = utworzICS({ uid: 'l', tytul: 'Odpust', data: '2027-08-14', godzina: '10:00' }, STAMP);
    expect(ics).toContain('DTSTART:20270814T080000Z\r\n');
  });

  it('wydarzenie całodniowe: DTSTART;VALUE=DATE i dzień następny jako koniec (także na przełomie miesiąca)', () => {
    const ics = utworzICS({ uid: 'b', tytul: 'Odpust', data: '2026-11-30' }, STAMP);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261130\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20261201\r\n');
  });

  it('wielodniowe całodniowe: koniec wyłącznie (dzień po ostatnim)', () => {
    const ics = utworzICS(
      { uid: 'r', tytul: 'Rekolekcje', data: '2027-03-14', koniec: { data: '2027-03-16' } },
      STAMP,
    );
    expect(ics).toContain('DTSTART;VALUE=DATE:20270314\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20270317\r\n');
  });

  it('koniec z godziną — także przez zmianę czasu (28.03.2027)', () => {
    const ics = utworzICS(
      {
        uid: 'z',
        tytul: 'Czuwanie',
        data: '2027-03-27',
        godzina: '20:00',
        koniec: { data: '2027-03-28', godzina: '08:00' },
      },
      STAMP,
    );
    expect(ics).toContain('DTSTART:20270327T190000Z\r\n'); // CET
    expect(ics).toContain('DTEND:20270328T060000Z\r\n'); // CEST
  });

  it('odwołane: STATUS:CANCELLED i dopisek w tytule', () => {
    const ics = utworzICS({ uid: 'o', tytul: 'Koncert', data: '2026-12-27', odwolane: true }, STAMP);
    expect(ics).toContain('STATUS:CANCELLED\r\n');
    expect(ics).toContain('SUMMARY:ODWOŁANE: Koncert\r\n');
  });

  it('wiele wydarzeń i nazwa kalendarza (subskrypcja)', () => {
    const ics = utworzICS(
      [
        { uid: '1', tytul: 'A', data: '2026-12-01' },
        { uid: '2', tytul: 'B', data: '2026-12-02' },
      ],
      { ...STAMP, nazwa: 'Terminarz parafii' },
    );
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('X-WR-CALNAME:Terminarz parafii\r\n');
  });

  it('escapuje przecinki, średniki, ukośniki wsteczne i nowe linie', () => {
    const ics = utworzICS(
      { uid: 'c', tytul: 'A, B; C\\D', data: '2026-11-11', opis: 'linia 1\nlinia 2' },
      STAMP,
    );
    expect(ics).toContain('SUMMARY:A\\, B\\; C\\\\D\r\n');
    expect(ics).toContain('DESCRIPTION:linia 1\\nlinia 2\r\n');
  });

  it('łamie linie po 75 bajtach UTF-8, nie rozcinając polskich liter', () => {
    const dlugi = 'Spotkanie kandydatów do bierzmowania – żółć ąęśćźń '.repeat(4);
    const ics = utworzICS({ uid: 'd', tytul: dlugi, data: '2026-11-14', godzina: '16:00' }, STAMP);
    const enc = new TextEncoder();
    for (const linia of ics.split('\r\n')) expect(enc.encode(linia).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, '')).toContain(`SUMMARY:${dlugi}`);
  });
});
