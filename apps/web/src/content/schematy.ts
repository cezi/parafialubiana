// Schematy treści (E2-1). Komunikaty błędów po polsku — trafiają do logu CI, gdy wpis z panelu jest niepoprawny.
// Daty w treściach: czas lokalny parafii (Europe/Warsaw), format RRRR-MM-DD; godziny GG:MM.
import { z } from 'astro/zod';

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
const RE_GODZINA = /^([01]?\d|2[0-3]):[0-5]\d$/;

function poprawnaData(d: string): boolean {
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

const dzienTygodnia = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay(); // 0 = niedziela
const plusDni = (d: string, n: number) => {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

/** Data RRRR-MM-DD. YAML zamienia niecytowane daty na obiekt Date — sprowadzamy je z powrotem do tekstu. */
export const data = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z
    .string({ error: 'Brak daty' })
    .regex(RE_DATA, 'Data w formacie RRRR-MM-DD, np. 2026-11-29')
    .refine((d) => !RE_DATA.test(d) || poprawnaData(d), 'Taka data nie istnieje'),
);

/** Godzina GG:MM. Pole czasu w panelu może zapisać sekundy (16:30:00) — obcinamy je. */
export const godzina = z.preprocess(
  (v) => (typeof v === 'string' ? v.replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1') : v),
  z.string({ error: 'Brak godziny' }).regex(RE_GODZINA, 'Godzina w formacie GG:MM, np. 18:00'),
);

/** Plik z biblioteki mediów panelu (public/uploads/…), np. /uploads/kronika/roraty.webp */
export const plik = z
  .string({ error: 'Brak pliku' })
  .startsWith('/uploads/', 'Plik musi pochodzić z biblioteki mediów panelu (/uploads/…)');

/** Pole opcjonalne. Panel zapisuje wyczyszczone pole jako '' (albo null) — traktujemy to jak brak wartości. */
export const opcjonalne = <T extends z.ZodType>(schemat: T) =>
  z.preprocess((v) => (v === null || (typeof v === 'string' && v.trim() === '') ? undefined : v), schemat.optional());

const tekst = (pole: string) =>
  z
    .string({ error: `Brak pola „${pole}”` })
    .trim()
    .min(1, `Pole „${pole}” jest puste`);

// ---------- Ogłoszenia (1 plik na tydzień, D-09) ----------
export const ogloszenia = z.object({
  data: data,
  tytul: tekst('Tytuł'),
  punkty: z
    .array(
      z.object({
        tresc: tekst('Treść punktu'),
        tematy: z.array(z.string()).default([]), // identyfikatory z ustawień „tematy” (D-15)
      }),
    )
    .min(1, 'Ogłoszenia muszą mieć co najmniej jeden punkt'),
  wyroznione: z.boolean().default(false),
  opublikowane: z.boolean().default(true),
  powiadomienie: z.boolean().default(true), // push po publikacji (E4)
});

// ---------- Intencje (1 plik na tydzień) ----------
export const intencje = z
  .object({
    tydzien_od: data.refine((d) => dzienTygodnia(d) === 1, 'Tydzień intencji zaczyna się w poniedziałek'),
    dni: z
      .array(
        z.object({
          data: data,
          swieto: opcjonalne(z.string()),
          msze: z
            .array(
              z.object({
                godzina: godzina,
                miejsce: opcjonalne(z.string()),
                intencje: z.array(tekst('Intencja')).min(1, 'Msza bez intencji — wpisz np. „Za parafian”'),
                uwaga: opcjonalne(z.string()),
              }),
            )
            .min(1, 'Dzień bez Mszy — usuń go albo dodaj Mszę'),
        }),
      )
      .min(1, 'Tydzień intencji jest pusty'),
  })
  .superRefine((t, ctx) => {
    const koniec = plusDni(t.tydzien_od, 6);
    const widziane = new Set<string>();
    t.dni.forEach((d, i) => {
      if (d.data < t.tydzien_od || d.data > koniec)
        ctx.addIssue({
          code: 'custom',
          path: ['dni', i, 'data'],
          message: `Dzień ${d.data} jest poza tygodniem ${t.tydzien_od}–${koniec}`,
        });
      if (widziane.has(d.data))
        ctx.addIssue({
          code: 'custom',
          path: ['dni', i, 'data'],
          message: `Dzień ${d.data} występuje dwa razy`,
        });
      widziane.add(d.data);
    });
  });

// ---------- Wydarzenia (terminarz) ----------
export const wydarzenia = (obraz: z.ZodType = plik) =>
  z
    .object({
      tytul: tekst('Tytuł'),
      data: data,
      godzina: opcjonalne(godzina), // brak = całodniowe
      koniec_data: opcjonalne(data),
      koniec_godzina: opcjonalne(godzina),
      miejsce: opcjonalne(z.string()),
      grafika: opcjonalne(obraz),
      status: z.enum(['planowane', 'odwolane']).default('planowane'),
      // co-miesiac = ten sam dzień tygodnia w miesiącu, np. II niedziela
      cyklicznosc: z.enum(['brak', 'co-tydzien', 'co-miesiac']).default('brak'),
      cyklicznosc_do: opcjonalne(data),
      odwolane_terminy: z.array(data).optional(), // pojedyncze odwołane powtórzenia (np. jedna niedziela)
      przypomnienie: z.enum(['brak', 'dzien-wczesniej', 'w-dniu']).default('brak'), // push (D-08)
    })
    .superRefine((w, ctx) => {
      if (w.koniec_data && w.koniec_data < w.data)
        ctx.addIssue({
          code: 'custom',
          path: ['koniec_data'],
          message: 'Koniec wydarzenia przed jego początkiem',
        });
      if (w.cyklicznosc !== 'brak' && !w.cyklicznosc_do)
        ctx.addIssue({
          code: 'custom',
          path: ['cyklicznosc_do'],
          message: 'Wydarzenie cykliczne — podaj, do kiedy się powtarza',
        });
      if (w.cyklicznosc_do && w.cyklicznosc_do < w.data)
        ctx.addIssue({
          code: 'custom',
          path: ['cyklicznosc_do'],
          message: 'Koniec powtarzania przed pierwszym terminem',
        });
      if (w.koniec_godzina && !w.godzina)
        ctx.addIssue({
          code: 'custom',
          path: ['godzina'],
          message: 'Podano godzinę zakończenia — podaj też godzinę rozpoczęcia',
        });
      if (
        w.godzina &&
        w.koniec_godzina &&
        !w.koniec_data &&
        w.koniec_godzina.padStart(5, '0') < w.godzina.padStart(5, '0')
      )
        ctx.addIssue({
          code: 'custom',
          path: ['koniec_godzina'],
          message: 'Godzina zakończenia przed godziną rozpoczęcia',
        });
    });

// ---------- Nekrologi (zasady parafii z 25.11) ----------
const termin = z.object({ data: data, godzina: godzina, miejsce: opcjonalne(z.string()) });
export const nekrologi = z
  .object({
    imie_nazwisko: tekst('Imię i nazwisko'),
    wiek: opcjonalne(z.number().int().min(0).max(130)),
    data_smierci: data,
    pogrzeb: termin.extend({ miejsce: tekst('Miejsce pogrzebu') }),
    rozaniec: opcjonalne(termin),
    miejsce_pochowku: opcjonalne(z.string()),
    powiadomienie: z.boolean().default(false), // decyzja przy każdym nekrologu
  })
  .superRefine((n, ctx) => {
    if (n.pogrzeb.data < n.data_smierci)
      ctx.addIssue({
        code: 'custom',
        path: ['pogrzeb', 'data'],
        message: 'Data pogrzebu przed datą śmierci',
      });
  });

// ---------- Kronika (E2-9: potwierdzenie zgód przy zdjęciach; Standardy ochrony małoletnich § 13) ----------
// Rozpoznawalne dzieci tylko za pisemną zgodą rodziców — bez wyjątku dla „dużych grup” (surowiej niż Propozycja 2024).
export const kronika = (obraz: z.ZodType = plik) =>
  z
    .object({
      tytul: tekst('Tytuł'),
      data: data,
      zdjecia: z.array(z.object({ plik: obraz, opis: opcjonalne(z.string()) })).default([]),
      zgoda_na_zdjecia: opcjonalne(
        z.enum(['brak-rozpoznawalnych-dzieci', 'pisemne-zgody-rodzicow'], {
          error: 'Wybierz: brak rozpoznawalnych dzieci albo pisemne zgody rodziców',
        }),
      ),
    })
    .superRefine((k, ctx) => {
      if (k.zdjecia.length > 0 && !k.zgoda_na_zdjecia)
        ctx.addIssue({
          code: 'custom',
          path: ['zgoda_na_zdjecia'],
          message:
            'Wpis ze zdjęciami: potwierdź, że nie ma na nich rozpoznawalnych dzieci albo że parafia ma pisemne zgody rodziców',
        });
    });

// ---------- Biuletyn „Lubiano” ----------
export const biuletyn = (obraz: z.ZodType = plik) =>
  z.object({
    numer: tekst('Numer'),
    data: data,
    pdf: plik.refine((p) => p.toLowerCase().endsWith('.pdf'), 'Biuletyn musi być plikiem PDF'),
    okladka: opcjonalne(obraz),
    spis_tresci: z.array(z.string()).default([]),
  });

// ---------- Grupy i strony ----------
export const grupy = z.object({
  nazwa: tekst('Nazwa'),
  kolejnosc: z.number().int().default(100),
  spotkania: opcjonalne(z.string()),
  opiekun: opcjonalne(z.string()),
  kontakt: opcjonalne(z.string()),
  aktywna: z.boolean().default(true),
});

export const strony = z.object({
  tytul: tekst('Tytuł'),
  opis: opcjonalne(z.string()),
  dokumenty: z.array(z.object({ nazwa: tekst('Nazwa dokumentu'), plik: plik })).default([]),
});

// ---------- Ustawienia ----------
const telefon = z.string().regex(/^[+\d][\d ]{6,}$/, 'Numer telefonu: cyfry i spacje, np. 511 164 621');

export const ustawieniaParafia = z.object({
  nazwa: tekst('Nazwa'),
  nazwa_krotka: tekst('Nazwa krótka'),
  miejscowosc: tekst('Miejscowość'),
  miejscowosc_miejscownik: tekst('Miejscowość (w…)'),
  diecezja: tekst('Diecezja'),
  ulica: tekst('Ulica'),
  kod_miasto: z.string().regex(/^\d{2}-\d{3} .+/, 'Kod i miejscowość, np. 83-407 Łubiana'),
  telefon_komorkowy: telefon,
  telefon_stacjonarny: telefon,
  email: z.email('Niepoprawny adres e-mail'),
  proboszcz: tekst('Proboszcz'),
  kancelaria: tekst('Godziny kancelarii'),
  bank: tekst('Bank'),
  konto_pln: z.string().regex(/^\d{2}( \d{4}){6}$/, 'Numer konta: 26 cyfr w grupach, np. 31 1160 2202 …'),
  konto_eur: opcjonalne(z.string().regex(/^\d{2}( \d{4}){6}$/, 'Numer konta: 26 cyfr w grupach')),
  dopisek_przelewu: opcjonalne(z.string()),
  wplaty_online: opcjonalne(z.url('Adres strony wpłat online')),
});

export const ustawieniaMsze = z.object({
  niedziele: z.array(godzina).min(1, 'Podaj godziny Mszy w niedziele'),
  dni_powszednie: z.array(godzina).min(1, 'Podaj godziny Mszy w dni powszednie'),
  uwagi: opcjonalne(z.string()),
});

export const ustawieniaTematy = z
  .object({
    tematy: z.array(z.object({ id: tekst('Identyfikator'), nazwa: tekst('Nazwa tematu') })),
  })
  .superRefine((t, ctx) => {
    const id = new Set<string>();
    const nazwy = new Set<string>();
    t.tematy.forEach((x, i) => {
      if (id.has(x.id))
        ctx.addIssue({
          code: 'custom',
          path: ['tematy', i, 'id'],
          message: 'Powtórzony identyfikator tematu',
        });
      const n = x.nazwa.toLocaleLowerCase('pl-PL');
      if (nazwy.has(n))
        ctx.addIssue({
          code: 'custom',
          path: ['tematy', i, 'nazwa'],
          message: `Temat „${x.nazwa}” jest już na liście`,
        });
      id.add(x.id);
      nazwy.add(n);
    });
  });

export const ustawieniaDuszpasterze = z.object({
  proboszczowie: z.array(
    z.object({
      imie_nazwisko: tekst('Imię i nazwisko'),
      od: z.string().regex(/^\d{4}$/, 'Rok, np. 1983'),
      do: opcjonalne(z.string().regex(/^\d{4}$/, 'Rok, np. 2008')),
    }),
  ),
});

export const ustawieniaNabozenstwa = z.object({
  sekcje: z
    .array(
      z.object({
        tytul: tekst('Tytuł sekcji'),
        pozycje: z
          .array(z.object({ nazwa: tekst('Nazwa'), kiedy: tekst('Kiedy'), opis: opcjonalne(z.string()) }))
          .min(1, 'Sekcja bez pozycji'),
      }),
    )
    .min(1, 'Brak sekcji nabożeństw'),
});

export const ustawieniaCmentarz = z.object({
  wyszukiwarka_grobow: opcjonalne(z.url('Adres wyszukiwarki grobów')),
  informacje: opcjonalne(z.string()),
});
