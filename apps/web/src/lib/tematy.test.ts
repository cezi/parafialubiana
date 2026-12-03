import { describe, expect, it } from 'vitest';
import { dataKrotka, nieznaneTematy, punktyTematu, tematyZLiczba, type Tydzien } from './tematy';

const TYGODNIE: Tydzien[] = [
  {
    data: '2026-11-01',
    tytul: 'Wszystkich Świętych',
    punkty: [
      { tresc: 'a', tematy: ['cmentarz'] },
      { tresc: 'b' },
      { tresc: 'c', tematy: ['cmentarz', 'msze'] },
    ],
  },
  {
    data: '2026-11-22',
    tytul: 'Chrystusa Króla',
    punkty: [
      { tresc: 'd', tematy: ['msze'] },
      { tresc: 'e', tematy: ['cmentarz'] },
    ],
  },
];
const TEMATY = [
  { slug: 'msze', nazwa: 'Msze' },
  { slug: 'cmentarz', nazwa: 'Cmentarz' },
  { slug: 'koleda', nazwa: 'Kolęda' },
];

describe('punktyTematu', () => {
  it('najnowszy tydzień pierwszy, zachowana numeracja z pełnych ogłoszeń', () => {
    const w = punktyTematu(TYGODNIE, 'cmentarz');
    expect(w.map((x) => x.tydzien.data)).toEqual(['2026-11-22', '2026-11-01']);
    expect(w[1]!.punkty.map((p) => p.numer)).toEqual([1, 3]);
  });

  it('pomija tygodnie bez punktów z tematem', () => {
    expect(punktyTematu(TYGODNIE, 'msze').map((x) => x.tydzien.data)).toEqual(['2026-11-22', '2026-11-01']);
    expect(punktyTematu(TYGODNIE, 'koleda')).toEqual([]);
  });
});

describe('tematyZLiczba', () => {
  it('liczy punkty i pomija tematy bez punktów', () => {
    expect(tematyZLiczba(TYGODNIE, TEMATY)).toEqual([
      { slug: 'msze', nazwa: 'Msze', liczba: 2 },
      { slug: 'cmentarz', nazwa: 'Cmentarz', liczba: 3 },
    ]);
  });
});

describe('nieznaneTematy', () => {
  it('wykrywa tematy usunięte z listy', () => {
    expect(
      nieznaneTematy(
        TYGODNIE,
        TEMATY.filter((t) => t.slug !== 'cmentarz'),
      ),
    ).toEqual(['cmentarz']);
    expect(nieznaneTematy(TYGODNIE, TEMATY)).toEqual([]);
  });
});

describe('dataKrotka', () => {
  it('format jak w ogłoszeniach', () => {
    expect(dataKrotka('2026-11-01')).toBe('1.11.2026');
    expect(dataKrotka('2026-11-22')).toBe('22.11.2026');
  });
});
