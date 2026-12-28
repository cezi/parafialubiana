// Kryterium E2-1: błędny wpis = czerwony CI z czytelnym (polskim) komunikatem.
import { describe, expect, it } from 'vitest';
import * as s from './schematy';

/** Komunikaty błędów walidacji (do sprawdzania w testach). */
function bledy(
  schemat: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { message: string }[] } } },
  v: unknown,
) {
  const w = schemat.safeParse(v);
  return w.success ? [] : w.error!.issues.map((i) => i.message);
}

const OGLOSZENIA = {
  data: '2026-11-22',
  tytul: 'Uroczystość Chrystusa Króla',
  punkty: [{ tresc: 'Za tydzień Adwent.' }],
};

describe('daty i godziny', () => {
  it('przyjmuje datę z YAML (obiekt Date) i tekst', () => {
    expect(s.data.parse(new Date('2026-11-22T00:00:00Z'))).toBe('2026-11-22');
    expect(s.data.parse('2026-11-22')).toBe('2026-11-22');
  });

  it('odrzuca zły format i nieistniejącą datę po polsku', () => {
    expect(bledy(s.data, '22.11.2026')).toEqual(['Data w formacie RRRR-MM-DD, np. 2026-11-29']);
    expect(bledy(s.data, '2026-02-30')).toEqual(['Taka data nie istnieje']);
  });

  it('godzina GG:MM', () => {
    expect(s.godzina.parse('8:30')).toBe('8:30');
    expect(s.godzina.parse('16:30:00')).toBe('16:30'); // zapis z panelu z sekundami
    expect(bledy(s.godzina, '18.00')).toEqual(['Godzina w formacie GG:MM, np. 18:00']);
    expect(bledy(s.godzina, '24:00')).toHaveLength(1);
  });
});

describe('ogłoszenia', () => {
  it('poprawny wpis z wartościami domyślnymi', () => {
    const w = s.ogloszenia.parse(OGLOSZENIA);
    expect(w).toMatchObject({ wyroznione: false, opublikowane: true, powiadomienie: true });
    expect(w.punkty[0]!.tematy).toEqual([]);
  });

  it('brak punktów i pusty punkt — czytelne komunikaty', () => {
    expect(bledy(s.ogloszenia, { ...OGLOSZENIA, punkty: [] })).toEqual([
      'Ogłoszenia muszą mieć co najmniej jeden punkt',
    ]);
    expect(bledy(s.ogloszenia, { ...OGLOSZENIA, punkty: [{ tresc: '   ' }] })).toEqual([
      'Pole „Treść punktu” jest puste',
    ]);
  });
});

describe('intencje', () => {
  const TYDZIEN = {
    tydzien_od: '2026-11-16',
    dni: [{ data: '2026-11-16', msze: [{ godzina: '18:00', intencje: ['Za parafian'] }] }],
  };

  it('poprawny tydzień', () => {
    expect(s.intencje.safeParse(TYDZIEN).success).toBe(true);
  });

  it('tydzień od poniedziałku, dni w obrębie tygodnia, bez powtórzeń', () => {
    expect(bledy(s.intencje, { ...TYDZIEN, tydzien_od: '2026-11-17' })).toContain(
      'Tydzień intencji zaczyna się w poniedziałek',
    );
    expect(bledy(s.intencje, { ...TYDZIEN, dni: [{ ...TYDZIEN.dni[0], data: '2026-11-23' }] })).toEqual([
      'Dzień 2026-11-23 jest poza tygodniem 2026-11-16–2026-11-22',
    ]);
    expect(bledy(s.intencje, { ...TYDZIEN, dni: [TYDZIEN.dni[0], TYDZIEN.dni[0]] })).toEqual([
      'Dzień 2026-11-16 występuje dwa razy',
    ]);
  });

  it('Msza bez intencji', () => {
    const zly = { ...TYDZIEN, dni: [{ data: '2026-11-16', msze: [{ godzina: '18:00', intencje: [] }] }] };
    expect(bledy(s.intencje, zly)).toEqual(['Msza bez intencji — wpisz np. „Za parafian”']);
  });
});

describe('wydarzenia', () => {
  const W = s.wydarzenia();
  it('cykliczne wymaga daty końca powtarzania; koniec nie przed początkiem', () => {
    expect(bledy(W, { tytul: 'Otwarte drzwi', data: '2026-12-13', cyklicznosc: 'co-miesiac' })).toEqual([
      'Wydarzenie cykliczne — podaj, do kiedy się powtarza',
    ]);
    expect(bledy(W, { tytul: 'X', data: '2026-12-13', koniec_data: '2026-12-12' })).toEqual([
      'Koniec wydarzenia przed jego początkiem',
    ]);
    expect(W.parse({ tytul: 'Odpust', data: '2027-08-14' })).toMatchObject({
      status: 'planowane',
      przypomnienie: 'brak',
    });
  });

  it('godziny: koniec wymaga początku i nie może być wcześniej tego samego dnia; odwołane terminy jako daty', () => {
    expect(bledy(W, { tytul: 'X', data: '2026-12-13', koniec_godzina: '19:00' })).toEqual([
      'Podano godzinę zakończenia — podaj też godzinę rozpoczęcia',
    ]);
    expect(bledy(W, { tytul: 'X', data: '2026-12-13', godzina: '18:00', koniec_godzina: '9:30' })).toEqual([
      'Godzina zakończenia przed godziną rozpoczęcia',
    ]);
    expect(
      W.parse({
        tytul: 'Czuwanie',
        data: '2026-12-13',
        godzina: '20:00',
        koniec_data: '2026-12-14',
        koniec_godzina: '06:00',
        odwolane_terminy: [new Date('2026-12-20')],
      }),
    ).toMatchObject({ odwolane_terminy: ['2026-12-20'] });
  });
});

describe('nekrologi', () => {
  const N = {
    imie_nazwisko: 'Jan Kowalski',
    data_smierci: '2026-12-10',
    pogrzeb: { data: '2026-12-14', godzina: '11:00', miejsce: 'kościół parafialny' },
  };
  it('powiadomienie domyślnie wyłączone (decyzja przy każdym nekrologu)', () => {
    expect(s.nekrologi.parse(N).powiadomienie).toBe(false);
  });
  it('pogrzeb nie przed śmiercią', () => {
    expect(bledy(s.nekrologi, { ...N, pogrzeb: { ...N.pogrzeb, data: '2026-12-09' } })).toEqual([
      'Data pogrzebu przed datą śmierci',
    ]);
  });
});

describe('kronika (E2-9)', () => {
  const K = s.kronika();
  it('zdjęcia wymagają potwierdzenia zgód; bez zdjęć — nie', () => {
    expect(
      bledy(K, { tytul: 'Roraty', data: '2026-12-07', zdjecia: [{ plik: '/uploads/kronika/a.webp' }] })[0],
    ).toMatch(/pisemne zgody rodziców/);
    expect(
      K.safeParse({
        tytul: 'Roraty',
        data: '2026-12-07',
        zdjecia: [{ plik: '/uploads/kronika/a.webp' }],
        zgoda_na_zdjecia: 'pisemne-zgody-rodzicow',
      }).success,
    ).toBe(true);
    // § 13 standardów: brak wyjątku dla „dużej grupy”
    expect(
      K.safeParse({
        tytul: 'Roraty',
        data: '2026-12-07',
        zdjecia: [{ plik: '/uploads/kronika/a.webp' }],
        zgoda_na_zdjecia: 'duza-grupa',
      }).success,
    ).toBe(false);
    expect(K.safeParse({ tytul: 'Roraty', data: '2026-12-07' }).success).toBe(true);
  });
});

describe('ustawienia', () => {
  it('tematy: bez powtórzeń identyfikatorów i nazw (bez względu na wielkość liter)', () => {
    expect(
      bledy(s.ustawieniaTematy, {
        tematy: [
          { id: 'a', nazwa: 'Cmentarz' },
          { id: 'b', nazwa: 'cmentarz' },
          { id: 'a', nazwa: 'Kolęda' },
        ],
      }),
    ).toEqual(['Temat „cmentarz” jest już na liście', 'Powtórzony identyfikator tematu']);
  });

  it('numer konta i telefon — czytelne komunikaty', () => {
    const p = s.ustawieniaParafia.shape;
    expect(bledy(p.konto_pln, '3111602202000000064220 4848')).toEqual([
      'Numer konta: 26 cyfr w grupach, np. 31 1160 2202 …',
    ]);
    expect(bledy(p.telefon_komorkowy, 'tel. 511')).toEqual([
      'Numer telefonu: cyfry i spacje, np. 511 164 621',
    ]);
  });
});

describe('puste pola z panelu', () => {
  it("wyczyszczone pole opcjonalne ('' albo null) = brak wartości", () => {
    const g = s.grupy.parse({ nazwa: 'Marianki', spotkania: '', opiekun: '  ', kontakt: null });
    expect(g.spotkania).toBeUndefined();
    expect(g.opiekun).toBeUndefined();
    expect(g.kontakt).toBeUndefined();
  });

  it('zdjęcie Kroniki bez opisu — opis undefined (alt z numeru i tytułu)', () => {
    const k = s.kronika().parse({
      tytul: 'Roraty',
      data: '2026-12-20',
      zdjecia: [{ plik: '/uploads/kronika/a.webp', opis: '' }],
      zgoda_na_zdjecia: 'brak-rozpoznawalnych-dzieci',
    });
    expect(k.zdjecia[0]?.opis).toBeUndefined();
  });

  it('pusta zgoda przy zdjęciach nadal blokuje publikację', () => {
    const w = s.kronika().safeParse({
      tytul: 'Roraty',
      data: '2026-12-20',
      zdjecia: [{ plik: '/uploads/kronika/a.webp' }],
      zgoda_na_zdjecia: '',
    });
    expect(w.success).toBe(false);
  });
});
