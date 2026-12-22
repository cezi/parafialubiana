import { describe, expect, it } from 'vitest';
import { adres, daneKosciola, daneWydarzenia, jsonLd } from './seo';

const P = {
  ulica: 'ul. Kościelna 6',
  kod_miasto: '83-407 Łubiana',
  telefon_komorkowy: '511 164 621',
  telefon_stacjonarny: '58 687 43 01',
  email: 'plubiana@diecezja-pelplin.pl',
};
const SITE = new URL('https://parafialubiana.pl');

describe('dane strukturalne', () => {
  it('adres rozbity na kod i miejscowość', () => {
    expect(adres(P)).toMatchObject({
      postalCode: '83-407',
      addressLocality: 'Łubiana',
      addressCountry: 'PL',
    });
  });
  it('kościół', () => {
    const k = daneKosciola(P, SITE);
    expect(k['@type']).toBe('Church');
    expect(k.url).toBe('https://parafialubiana.pl/');
    expect(k.telephone).toContain('+48 511 164 621');
  });
  it('wydarzenie z godziną — czas zimowy i letni w UTC', () => {
    const url = new URL('https://parafialubiana.pl/terminarz/x/');
    const zima = daneWydarzenia(
      { tytul: 'Roraty', data: '2026-12-21', godzina: '18:00', odwolane: false },
      { url, parafia: P },
    );
    expect(zima.startDate).toBe('2026-12-21T17:00:00.000Z');
    expect(zima).not.toHaveProperty('endDate');
    expect(zima.eventStatus).toBe('https://schema.org/EventScheduled');
    const lato = daneWydarzenia(
      { tytul: 'Odpust', data: '2027-08-14', godzina: '11:00', koniecGodzina: '13:00', odwolane: true },
      { url, parafia: P },
    );
    expect(lato.startDate).toBe('2027-08-14T09:00:00.000Z');
    expect(lato.endDate).toBe('2027-08-14T11:00:00.000Z');
    expect(lato.eventStatus).toBe('https://schema.org/EventCancelled');
  });
  it('wydarzenie całodniowe wielodniowe — same daty', () => {
    const w = daneWydarzenia(
      { tytul: 'Rekolekcje', data: '2027-03-01', koniecData: '2027-03-03', odwolane: false },
      { url: new URL('https://parafialubiana.pl/terminarz/r/'), parafia: P },
    );
    expect(w.startDate).toBe('2027-03-01');
    expect(w.endDate).toBe('2027-03-03');
  });
  it('JSON-LD nie zamyka znacznika script', () => {
    expect(jsonLd({ a: '</script><script>alert(1)</script>' })).not.toContain('<');
  });
});
