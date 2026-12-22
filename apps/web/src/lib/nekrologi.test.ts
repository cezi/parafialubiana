import { describe, expect, it } from 'vitest';
import { aktualneNekrologi, opisSmierci, opisTerminu, opisWieku, widocznyDo } from './nekrologi';

const N = (data_smierci: string, pogrzeb: string, godzina = '11:00') => ({
  data_smierci,
  pogrzeb: { data: pogrzeb, godzina, miejsce: 'kościół parafialny' },
});

describe('widoczność nekrologu (7 dni, nie przed końcem pogrzebu)', () => {
  it('7 dni od śmierci, gdy pogrzeb wcześniej', () => {
    expect(widocznyDo(N('2026-12-10', '2026-12-14'))).toBe('2026-12-17');
  });
  it('dzień po pogrzebie, gdy pogrzeb później niż 7 dni od śmierci', () => {
    expect(widocznyDo(N('2026-12-10', '2026-12-19'))).toBe('2026-12-20');
  });
  it('przez przełom roku', () => {
    expect(widocznyDo(N('2026-12-28', '2026-12-31'))).toBe('2027-01-04');
  });
  it('filtruje i sortuje po terminie pogrzebu', () => {
    const lista = [
      N('2026-12-10', '2026-12-15', '13:00'),
      N('2026-12-01', '2026-12-05'),
      N('2026-12-11', '2026-12-15', '10:00'),
    ];
    const wynik = aktualneNekrologi(lista, '2026-12-12');
    expect(wynik.map((n) => n.pogrzeb.godzina)).toEqual(['10:00', '13:00']);
    expect(aktualneNekrologi(lista, '2026-12-17')).toHaveLength(2); // 10.12 + 7 = 17.12 włącznie
    expect(aktualneNekrologi(lista, '2026-12-18')).toHaveLength(1);
    expect(aktualneNekrologi(lista, '2026-12-19')).toHaveLength(0);
  });
  it('nie pokazuje nekrologu z datą śmierci w przyszłości (literówka w panelu)', () => {
    expect(aktualneNekrologi([N('2026-12-20', '2026-12-23')], '2026-12-12')).toHaveLength(0);
  });
});

describe('opisy', () => {
  it('wiek', () => {
    expect(opisWieku(84)).toBe('w wieku 84 lat');
    expect(opisWieku(1)).toBe('w wieku 1 roku');
    expect(opisWieku(0)).toBe('w wieku niespełna roku');
    expect(opisWieku(undefined)).toBe('');
  });
  it('śmierć i termin', () => {
    expect(opisSmierci({ data_smierci: '2026-12-10', wiek: 84 })).toBe(
      'zm. 10 grudnia 2026 r., w wieku 84 lat',
    );
    expect(opisSmierci({ data_smierci: '2026-12-10' })).toBe('zm. 10 grudnia 2026 r.');
    expect(opisTerminu({ data: '2026-12-14', godzina: '9:30' })).toBe('poniedziałek, 14 grudnia, godz. 9:30');
  });
});
