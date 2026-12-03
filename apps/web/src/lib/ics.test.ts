import { describe, expect, it } from 'vitest';
import { utworzICS } from './ics';

const STAMP = new Date('2026-11-01T12:00:00Z');

describe('utworzICS', () => {
  it('wydarzenie z godziną: czas lokalny → UTC (zima), domyślnie 60 min', () => {
    const ics = utworzICS({
      uid: 'a@parafialubiana.pl',
      tytul: 'Msza za Ojczyznę',
      data: '2026-11-11',
      godzina: '10:00',
      znacznikCzasu: STAMP,
    });
    expect(ics).toContain('DTSTART:20261111T090000Z\r\n');
    expect(ics).toContain('DTEND:20261111T100000Z\r\n');
    expect(ics).toContain('DTSTAMP:20261101T120000Z\r\n');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('wydarzenie latem: 10:00 = 08:00 UTC', () => {
    const ics = utworzICS({
      uid: 'l',
      tytul: 'Odpust',
      data: '2027-08-14',
      godzina: '10:00',
      znacznikCzasu: STAMP,
    });
    expect(ics).toContain('DTSTART:20270814T080000Z\r\n');
  });

  it('wydarzenie całodniowe: DTSTART;VALUE=DATE i dzień następny jako koniec (także na przełomie miesiąca)', () => {
    const ics = utworzICS({ uid: 'b', tytul: 'Odpust', data: '2026-11-30', znacznikCzasu: STAMP });
    expect(ics).toContain('DTSTART;VALUE=DATE:20261130\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20261201\r\n');
  });

  it('escapuje przecinki, średniki, ukośniki wsteczne i nowe linie', () => {
    const ics = utworzICS({
      uid: 'c',
      tytul: 'A, B; C\\D',
      data: '2026-11-11',
      opis: 'linia 1\nlinia 2',
      znacznikCzasu: STAMP,
    });
    expect(ics).toContain('SUMMARY:A\\, B\\; C\\\\D\r\n');
    expect(ics).toContain('DESCRIPTION:linia 1\\nlinia 2\r\n');
  });

  it('łamie linie po 75 bajtach UTF-8, nie rozcinając polskich liter', () => {
    const dlugi = 'Spotkanie kandydatów do bierzmowania – żółć ąęśćźń '.repeat(4);
    const ics = utworzICS({
      uid: 'd',
      tytul: dlugi,
      data: '2026-11-14',
      godzina: '16:00',
      znacznikCzasu: STAMP,
    });
    const enc = new TextEncoder();
    for (const linia of ics.split('\r\n')) expect(enc.encode(linia).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, '')).toContain(`SUMMARY:${dlugi}`);
  });
});
