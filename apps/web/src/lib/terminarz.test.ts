import { describe, expect, it } from 'vitest';
import { utworzICS } from './ics';
import {
  datyPowtorzen,
  dodajMiesiace,
  doICS,
  ktoryWMiesiacu,
  miesiaceTerminarza,
  nazwaMiesiaca,
  nTyDzienTygodnia,
  opisCyklicznosci,
  opisGodziny,
  siatkaMiesiaca,
  terminy,
  terminyWPrzedziale,
  type WpisWydarzenia,
  type Wydarzenie,
} from './terminarz';

const baza: Wydarzenie = { tytul: 'X', data: '2026-12-13', status: 'planowane', cyklicznosc: 'brak' };
const wpis = (id: string, dane: Partial<Wydarzenie>): WpisWydarzenia => ({ id, dane: { ...baza, ...dane } });

describe('dzień tygodnia w miesiącu', () => {
  it('13.12.2026 to II niedziela', () => {
    expect(ktoryWMiesiacu('2026-12-13')).toBe(2);
    expect(opisCyklicznosci({ data: '2026-12-13', cyklicznosc: 'co-miesiac' })).toBe('II niedziela miesiąca');
    expect(opisCyklicznosci({ data: '2026-12-13', cyklicznosc: 'co-tydzien' })).toBe(
      'co tydzień w niedzielę',
    );
    expect(opisCyklicznosci({ data: '2026-12-13', cyklicznosc: 'brak' })).toBeUndefined();
  });

  it('n-ty dzień tygodnia; brak V niedzieli w lutym 2027', () => {
    expect(nTyDzienTygodnia(2027, 1, 0, 2)).toBe('2027-01-10');
    expect(nTyDzienTygodnia(2027, 2, 0, 2)).toBe('2027-02-14');
    expect(nTyDzienTygodnia(2027, 2, 0, 5)).toBeUndefined();
    expect(nTyDzienTygodnia(2027, 5, 0, 5)).toBe('2027-05-30');
  });
});

describe('powtórzenia', () => {
  it('co miesiąc w II niedzielę — przez przełom roku', () => {
    expect(
      datyPowtorzen({ data: '2026-12-13', cyklicznosc: 'co-miesiac', cyklicznosc_do: '2027-04-30' }),
    ).toEqual(['2026-12-13', '2027-01-10', '2027-02-14', '2027-03-14', '2027-04-11']);
  });

  it('co miesiąc w V niedzielę — pomija miesiące bez niej', () => {
    expect(
      datyPowtorzen({ data: '2027-01-31', cyklicznosc: 'co-miesiac', cyklicznosc_do: '2027-06-30' }),
    ).toEqual(['2027-01-31', '2027-05-30']);
  });

  it('co tydzień, do daty włącznie', () => {
    expect(
      datyPowtorzen({ data: '2026-12-02', cyklicznosc: 'co-tydzien', cyklicznosc_do: '2026-12-23' }),
    ).toEqual(['2026-12-02', '2026-12-09', '2026-12-16', '2026-12-23']);
  });

  it('jednorazowe — tylko pierwszy termin', () => {
    expect(datyPowtorzen({ data: '2026-12-02', cyklicznosc: 'brak' })).toEqual(['2026-12-02']);
  });

  it('odwołany pojedynczy termin i całe wydarzenie', () => {
    const t = terminy(
      wpis('roraty', {
        data: '2026-12-02',
        cyklicznosc: 'co-tydzien',
        cyklicznosc_do: '2026-12-16',
        odwolane_terminy: ['2026-12-09'],
      }),
    );
    expect(t.map((x) => x.odwolane)).toEqual([false, true, false]);
    expect(terminy(wpis('k', { status: 'odwolane' }))[0]?.odwolane).toBe(true);
  });

  it('wielodniowe: koniec przesuwa się razem z powtórzeniem', () => {
    const t = terminy(
      wpis('w', {
        data: '2026-12-05',
        koniec_data: '2026-12-06',
        cyklicznosc: 'co-tydzien',
        cyklicznosc_do: '2026-12-12',
      }),
    );
    expect(t.map((x) => [x.data, x.koniecData])).toEqual([
      ['2026-12-05', '2026-12-06'],
      ['2026-12-12', '2026-12-13'],
    ]);
  });

  it('w przedziale: chronologicznie, z wielodniowymi zachodzącymi na początek', () => {
    const lista = terminyWPrzedziale(
      [
        wpis('b', { tytul: 'B', data: '2026-12-20', godzina: '9:00' }),
        wpis('a', { tytul: 'A', data: '2026-12-20', godzina: '18:00' }),
        wpis('r', { tytul: 'R', data: '2026-11-29', koniec_data: '2026-12-01' }),
        wpis('s', { tytul: 'S', data: '2026-11-15' }),
      ],
      '2026-12-01',
      '2026-12-31',
    );
    expect(lista.map((t) => t.tytul)).toEqual(['R', 'B', 'A']);
  });
});

describe('zmiana czasu (DST) w ICS powtórzeń', () => {
  it('co tydzień o 10:00 przez 28.03.2027: 09:00Z zimą, 08:00Z latem', () => {
    const t = terminy(
      wpis('msza', {
        data: '2027-03-21',
        godzina: '10:00',
        cyklicznosc: 'co-tydzien',
        cyklicznosc_do: '2027-03-28',
      }),
    );
    const ics = utworzICS(t.map((x) => doICS(x)));
    expect(ics).toContain('DTSTART:20270321T090000Z');
    expect(ics).toContain('DTSTART:20270328T080000Z');
    expect(ics).toContain('UID:msza-2027-03-21@parafialubiana.pl');
    expect(ics).toContain('UID:msza-2027-03-28@parafialubiana.pl');
  });

  it('co miesiąc o 18:00 przez 31.10.2027 (powrót czasu zimowego)', () => {
    const t = terminy(
      wpis('m', {
        data: '2027-10-10',
        godzina: '18:00',
        cyklicznosc: 'co-miesiac',
        cyklicznosc_do: '2027-11-30',
      }),
    );
    const ics = utworzICS(t.map((x) => doICS(x)));
    expect(ics).toContain('DTSTART:20271010T160000Z');
    expect(ics).toContain('DTSTART:20271114T170000Z');
  });
});

describe('miesiąc', () => {
  it('nazwa i przesuwanie', () => {
    expect(nazwaMiesiaca('2026-12')).toBe('Grudzień 2026');
    expect(dodajMiesiace('2026-12', 1)).toBe('2027-01');
    expect(dodajMiesiace('2027-01', -1)).toBe('2026-12');
  });

  it('siatka od poniedziałku: grudzień 2026 zaczyna się we wtorek', () => {
    const s = siatkaMiesiaca('2026-12');
    expect(s[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(s.every((tydzien) => tydzien.length === 7)).toBe(true);
    expect(s.flat().filter(Boolean)).toHaveLength(31);
  });

  it('miesiące ze stronami: min. 3, do ostatniego wydarzenia, maks. 13', () => {
    const t = (data: string) => terminy(wpis('x', { data }))[0]!;
    expect(miesiaceTerminarza('2026-12-17', [])).toEqual(['2026-12', '2027-01', '2027-02']);
    expect(miesiaceTerminarza('2026-12-17', [t('2027-05-01')])).toHaveLength(6);
    expect(miesiaceTerminarza('2026-12-17', [t('2029-01-01')])).toHaveLength(13);
  });

  it('luty 2027 zaczyna się w poniedziałek — 4 pełne tygodnie', () => {
    expect(siatkaMiesiaca('2027-02')).toHaveLength(4);
  });
});

describe('opis godziny', () => {
  it.each([
    [{ godzina: '09:00' }, '9:00'],
    [{ godzina: '18:00', koniecGodzina: '19:30' }, '18:00–19:30'],
    [{}, 'cały dzień'],
    [{ koniecData: '2026-12-20' }, 'do 20 grudnia'],
    [{ godzina: '17:00', koniecData: '2026-12-20' }, '17:00, do 20 grudnia'],
  ])('%o → %s', (t, oczekiwany) => {
    expect(opisGodziny(t)).toBe(oczekiwany);
  });
});
