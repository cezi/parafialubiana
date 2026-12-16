import { describe, expect, it } from 'vitest';
import {
  dataKrotka,
  nieznaneTematy,
  punktyTematu,
  slugTematu,
  tematyZLiczba,
  tematyZUstawien,
  type Tydzien,
} from './tematy';

const TEMATY = tematyZUstawien([
  { id: 'u-msze', nazwa: 'Msze' },
  { id: 'u-cm', nazwa: 'Cmentarz' },
  { id: 'u-kol', nazwa: 'Kolęda' },
]);

const TYGODNIE: Tydzien[] = [
  {
    data: '2026-11-01',
    tytul: 'Wszystkich Świętych',
    punkty: [{ tresc: 'a', tematy: ['u-cm'] }, { tresc: 'b' }, { tresc: 'c', tematy: ['u-cm', 'u-msze'] }],
  },
  {
    data: '2026-11-22',
    tytul: 'Chrystusa Króla',
    punkty: [
      { tresc: 'd', tematy: ['u-msze'] },
      { tresc: 'e', tematy: ['u-cm'] },
    ],
  },
];

describe('slugTematu / tematyZUstawien', () => {
  it('polskie litery i spacje', () => {
    expect(slugTematu('Msze i nabożeństwa')).toBe('msze-i-nabozenstwa');
    expect(slugTematu('Kolęda')).toBe('koleda');
    expect(slugTematu('Dzieła Miłosierdzia!')).toBe('dziela-milosierdzia');
  });

  it('unikatowe adresy przy podobnych nazwach', () => {
    expect(
      tematyZUstawien([
        { id: '1', nazwa: 'Kolęda' },
        { id: '2', nazwa: 'Koleda' },
      ]).map((t) => t.slug),
    ).toEqual(['koleda', 'koleda-2']);
  });
});

describe('punktyTematu', () => {
  it('najnowszy tydzień pierwszy, zachowana numeracja z pełnych ogłoszeń', () => {
    const w = punktyTematu(TYGODNIE, 'u-cm');
    expect(w.map((x) => x.tydzien.data)).toEqual(['2026-11-22', '2026-11-01']);
    expect(w[1]!.punkty.map((p) => p.numer)).toEqual([1, 3]);
  });

  it('pomija tygodnie bez punktów z tematem', () => {
    expect(punktyTematu(TYGODNIE, 'u-kol')).toEqual([]);
  });
});

describe('tematyZLiczba', () => {
  it('liczy punkty i pomija tematy bez punktów', () => {
    expect(tematyZLiczba(TYGODNIE, TEMATY).map((t) => [t.slug, t.liczba])).toEqual([
      ['msze', 2],
      ['cmentarz', 3],
    ]);
  });
});

describe('nieznaneTematy', () => {
  it('wykrywa tematy usunięte z listy', () => {
    expect(
      nieznaneTematy(
        TYGODNIE,
        TEMATY.filter((t) => t.id !== 'u-cm'),
      ),
    ).toEqual(['u-cm']);
    expect(nieznaneTematy(TYGODNIE, TEMATY)).toEqual([]);
  });
});

describe('dataKrotka', () => {
  it('format jak w ogłoszeniach', () => {
    expect(dataKrotka('2026-11-01')).toBe('1.11.2026');
  });
});
