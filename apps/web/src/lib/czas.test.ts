import { describe, expect, it } from 'vitest';
import { formatujDate, lokalnyDoUTC, przesuniecieMinuty } from './czas';

describe('lokalnyDoUTC (Europe/Warsaw → UTC)', () => {
  it('zimą: 9:00 = 8:00 UTC', () => {
    expect(lokalnyDoUTC('2026-11-29', '09:00').toISOString()).toBe('2026-11-29T08:00:00.000Z');
  });

  it('latem: 9:00 = 7:00 UTC', () => {
    expect(lokalnyDoUTC('2026-07-01', '09:00').toISOString()).toBe('2026-07-01T07:00:00.000Z');
  });

  it('dzień zmiany na czas zimowy (25.10.2026): 9:00 = 8:00 UTC', () => {
    expect(lokalnyDoUTC('2026-10-25', '09:00').toISOString()).toBe('2026-10-25T08:00:00.000Z');
  });

  it('dzień zmiany na czas letni (28.03.2027): 9:00 = 7:00 UTC', () => {
    expect(lokalnyDoUTC('2027-03-28', '09:00').toISOString()).toBe('2027-03-28T07:00:00.000Z');
  });

  it('godzina nieistniejąca przy zmianie na czas letni (2:30) przesuwa się na 3:30', () => {
    expect(lokalnyDoUTC('2027-03-28', '02:30').toISOString()).toBe('2027-03-28T01:30:00.000Z');
  });

  it('dzień zmiany na czas zimowy: 19:00 dnia poprzedniego (przypomnienie) = 17:00 UTC', () => {
    expect(lokalnyDoUTC('2026-10-24', '19:00').toISOString()).toBe('2026-10-24T17:00:00.000Z');
  });

  it('odrzuca błędny format', () => {
    expect(() => lokalnyDoUTC('29.11.2026', '09:00')).toThrow();
  });
});

describe('przesuniecieMinuty', () => {
  it('60 min zimą, 120 min latem', () => {
    expect(przesuniecieMinuty(new Date('2026-01-15T12:00:00Z'))).toBe(60);
    expect(przesuniecieMinuty(new Date('2026-07-15T12:00:00Z'))).toBe(120);
  });
});

describe('formatujDate', () => {
  it('pełna data po polsku w strefie parafii (także dla chwili tuż przed północą UTC)', () => {
    expect(formatujDate(new Date('2026-11-28T23:30:00Z'))).toBe('niedziela, 29 listopada 2026');
  });
});

import { kafelekDaty } from './czas';

describe('kafelekDaty', () => {
  it('skróty po polsku, w strefie parafii', () => {
    expect(kafelekDaty(lokalnyDoUTC('2026-11-11', '10:00'))).toEqual({
      dzien: '11',
      miesiac: 'LIS',
      dzienTygodnia: 'ŚR',
    });
    expect(kafelekDaty(lokalnyDoUTC('2026-11-29', '00:30'))).toEqual({
      dzien: '29',
      miesiac: 'LIS',
      dzienTygodnia: 'ND',
    });
  });
});
