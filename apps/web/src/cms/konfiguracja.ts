// Konfiguracja panelu Sveltia CMS (E2-2). Nazwy pól = schematy z src/content/schematy.ts (spójność sprawdza test).
// Ścieżki z „/” na początku są względne wobec katalogu głównego repozytorium (monorepo: strona w apps/web/).
import type { CmsConfig, Field } from '@sveltia/cms';

export const ADRES_LOGOWANIA = 'https://parafialubiana-cms.parafialubiana.workers.dev';
const TRESC = 'apps/web/src/content';

// ---------- Pola wielokrotnego użytku ----------
const data = (name: string, label: string, required = true): Field => ({
  name,
  label,
  widget: 'datetime',
  type: 'date',
  required,
});
const godzina = (name: string, label: string, required = true): Field => ({
  name,
  label,
  widget: 'datetime',
  type: 'time',
  format: 'HH:mm', // bez sekund (domyślnie panel zapisuje 16:30:00)
  required,
  hint: 'np. 18:00',
});
const tekst = (name: string, label: string, required = true, hint?: string): Field => ({
  name,
  label,
  widget: 'string',
  required,
  ...(hint ? { hint } : {}),
});
/** Krótki tekst z formatowaniem — bez obrazów i nagłówków (punkty ogłoszeń; E0-5: pusty obraz w środku słowa). */
const tekstFormatowany = (name: string, label: string): Field => ({
  name,
  label,
  widget: 'richtext',
  minimal: true,
  buttons: ['bold', 'italic', 'link'],
  editor_components: [],
  modes: ['rich_text'],
});

export const konfiguracja: CmsConfig = {
  load_config_file: false,
  app_title: 'Parafia Łubiana — panel',
  site_url: 'https://parafialubiana.parafialubiana.workers.dev',
  display_url: 'https://parafialubiana.parafialubiana.workers.dev',

  backend: {
    name: 'github',
    repo: 'cezi/parafialubiana',
    branch: 'main',
    auth_type: 'additions',
    base_url: ADRES_LOGOWANIA,
    commit_messages: {
      create: 'Treść: nowy wpis „{{slug}}” ({{collection}})',
      update: 'Treść: zmiana „{{slug}}” ({{collection}})',
      delete: 'Treść: usunięcie „{{slug}}” ({{collection}})',
      uploadMedia: 'Treść: nowy plik „{{path}}”',
      updateMedia: 'Treść: zmiana pliku „{{path}}”',
      deleteMedia: 'Treść: usunięcie pliku „{{path}}”',
    },
  },

  media_folder: '/apps/web/public/uploads',
  public_folder: '/uploads',
  media_libraries: {
    default: {
      config: {
        max_file_size: 26_214_400, // 25 MB (zdjęcia z telefonu przechodzą, filmy nie)
        transformations: { raster_image: { format: 'webp', quality: 80, width: 1600, height: 1600 } },
      },
    },
  },

  slug: { encoding: 'ascii', clean_accents: true },

  collections: [
    // ---------- Ogłoszenia ----------
    {
      name: 'ogloszenia',
      label: 'Ogłoszenia parafialne',
      label_singular: 'Ogłoszenia tygodnia',
      description: 'Jeden wpis na tydzień: data niedzieli i kolejne punkty ogłoszeń.',
      folder: `${TRESC}/ogloszenia`,
      extension: 'yml',
      format: 'yml',
      create: true,
      slug: '{{fields.data}}',
      identifier_field: 'tytul',
      summary: '{{data}} — {{tytul}}',
      sortable_fields: { fields: ['data'], default: { field: 'data', direction: 'descending' } },
      fields: [
        data('data', 'Data (niedziela)'),
        tekst('tytul', 'Niedziela / uroczystość', true, 'np. XXXIII Niedziela Zwykła'),
        {
          name: 'punkty',
          label: 'Punkty ogłoszeń',
          label_singular: 'Punkt',
          widget: 'list',
          min: 1,
          summary: '{{fields.tresc | truncate(80)}}',
          fields: [
            tekstFormatowany('tresc', 'Treść'),
            {
              name: 'tematy',
              label: 'Tematy',
              widget: 'relation',
              collection: 'ustawienia',
              file: 'tematy',
              value_field: 'tematy.*.id',
              display_fields: ['tematy.*.nazwa'],
              search_fields: ['tematy.*.nazwa'],
              multiple: true,
              required: false,
              hint: 'Nieobowiązkowe. Listę tematów zmienisz w Ustawienia → Tematy ogłoszeń.',
            },
          ],
        },
        { name: 'wyroznione', label: 'Wyróżnione na stronie głównej', widget: 'boolean', default: false },
        { name: 'opublikowane', label: 'Opublikowane', widget: 'boolean', default: true },
        {
          name: 'powiadomienie',
          label: 'Wyślij powiadomienie po publikacji',
          widget: 'boolean',
          default: true,
          hint: 'Parafianie z włączonymi powiadomieniami dostaną informację o nowych ogłoszeniach.',
        },
      ],
    },

    // ---------- Intencje ----------
    {
      name: 'intencje',
      label: 'Intencje mszalne',
      label_singular: 'Tydzień intencji',
      description:
        'Jeden wpis na tydzień (od poniedziałku). W intencjach za osoby żyjące, zwłaszcza o zdrowie — tylko imię, bez nazwiska.',
      folder: `${TRESC}/intencje`,
      extension: 'yml',
      format: 'yml',
      create: true,
      slug: '{{fields.tydzien_od}}',
      identifier_field: 'tydzien_od',
      summary: 'Tydzień od {{tydzien_od}}',
      sortable_fields: { fields: ['tydzien_od'], default: { field: 'tydzien_od', direction: 'descending' } },
      fields: [
        data('tydzien_od', 'Tydzień od (poniedziałek)'),
        {
          name: 'dni',
          label: 'Dni',
          label_singular: 'Dzień',
          widget: 'list',
          min: 1,
          summary: '{{fields.data}} {{fields.swieto}}',
          fields: [
            data('data', 'Dzień'),
            tekst('swieto', 'Święto / wspomnienie', false),
            {
              name: 'msze',
              label: 'Msze',
              label_singular: 'Msza',
              widget: 'list',
              min: 1,
              summary: '{{fields.godzina}}',
              fields: [
                godzina('godzina', 'Godzina'),
                tekst('miejsce', 'Miejsce', false, 'Tylko gdy inne niż kościół parafialny'),
                {
                  name: 'intencje',
                  label: 'Intencje',
                  label_singular: 'Intencja',
                  widget: 'list',
                  min: 1,
                  field: { name: 'intencja', label: 'Intencja', widget: 'string' },
                },
                tekst('uwaga', 'Uwaga', false, 'np. Po Mszy nowenna'),
              ],
            },
          ],
        },
      ],
    },

    // ---------- Wydarzenia ----------
    {
      name: 'wydarzenia',
      label: 'Terminarz',
      label_singular: 'Wydarzenie',
      folder: `${TRESC}/wydarzenia`,
      create: true,
      slug: '{{fields.data}}-{{fields.tytul}}',
      summary: '{{data}} — {{tytul}}',
      sortable_fields: { fields: ['data'], default: { field: 'data', direction: 'descending' } },
      media_folder: '/apps/web/public/uploads/wydarzenia',
      public_folder: '/uploads/wydarzenia',
      fields: [
        tekst('tytul', 'Tytuł'),
        data('data', 'Data'),
        godzina('godzina', 'Godzina', false),
        data('koniec_data', 'Data zakończenia', false),
        godzina('koniec_godzina', 'Godzina zakończenia', false),
        tekst('miejsce', 'Miejsce', false, 'np. kościół, salka parafialna'),
        { name: 'grafika', label: 'Grafika / plakat', widget: 'image', required: false },
        {
          name: 'status',
          label: 'Status',
          widget: 'select',
          default: 'planowane',
          options: [
            { label: 'Planowane', value: 'planowane' },
            { label: 'Odwołane', value: 'odwolane' },
          ],
        },
        {
          name: 'cyklicznosc',
          label: 'Powtarzanie',
          widget: 'select',
          default: 'brak',
          options: [
            { label: 'Jednorazowe', value: 'brak' },
            { label: 'Co tydzień', value: 'co-tydzien' },
            { label: 'Co miesiąc w ten sam dzień tygodnia (np. II niedziela)', value: 'co-miesiac' },
          ],
        },
        data('cyklicznosc_do', 'Powtarzaj do', false),
        {
          name: 'odwolane_terminy',
          label: 'Odwołane pojedyncze terminy',
          hint: 'Tylko dla wydarzeń powtarzanych — np. jedna niedziela, w którą spotkania nie będzie.',
          widget: 'list',
          required: false,
          field: data('data', 'Data'),
        },
        {
          name: 'przypomnienie',
          label: 'Przypomnienie (powiadomienie)',
          widget: 'select',
          default: 'brak',
          options: [
            { label: 'Bez przypomnienia', value: 'brak' },
            { label: 'Dzień wcześniej o 19:00', value: 'dzien-wczesniej' },
            { label: 'W dniu wydarzenia o 9:00', value: 'w-dniu' },
          ],
        },
        { name: 'body', label: 'Opis', widget: 'richtext', required: false, editor_components: [] },
      ],
    },

    // ---------- Nekrologi ----------
    {
      name: 'nekrologi',
      label: 'Nekrologi',
      label_singular: 'Nekrolog',
      description: 'Widoczne 7 dni. Nie publikujemy, gdy rodzina sobie nie życzy.',
      folder: `${TRESC}/nekrologi`,
      extension: 'yml',
      format: 'yml',
      create: true,
      slug: '{{fields.data_smierci}}-{{fields.imie_nazwisko}}',
      identifier_field: 'imie_nazwisko',
      summary: '{{imie_nazwisko}} (zm. {{data_smierci}})',
      sortable_fields: {
        fields: ['data_smierci'],
        default: { field: 'data_smierci', direction: 'descending' },
      },
      fields: [
        tekst('imie_nazwisko', 'Imię i nazwisko'),
        {
          name: 'wiek',
          label: 'Wiek',
          widget: 'number',
          value_type: 'int',
          min: 0,
          max: 130,
          required: false,
        },
        data('data_smierci', 'Data śmierci'),
        {
          name: 'pogrzeb',
          label: 'Pogrzeb',
          widget: 'object',
          fields: [data('data', 'Data'), godzina('godzina', 'Godzina'), tekst('miejsce', 'Miejsce')],
        },
        {
          name: 'rozaniec',
          label: 'Różaniec za zmarłego',
          widget: 'object',
          required: false,
          fields: [data('data', 'Data'), godzina('godzina', 'Godzina'), tekst('miejsce', 'Miejsce', false)],
        },
        tekst('miejsce_pochowku', 'Miejsce pochówku', false),
        {
          name: 'powiadomienie',
          label: 'Wyślij powiadomienie',
          widget: 'boolean',
          default: false,
          hint: 'Decyzja przy każdym nekrologu.',
        },
      ],
    },

    // ---------- Kronika ----------
    {
      name: 'kronika',
      label: 'Kronika parafii',
      label_singular: 'Wpis do Kroniki',
      description:
        'Zdjęć z rozpoznawalnymi dziećmi nie publikujemy bez pisemnej zgody rodziców (Standardy ochrony małoletnich).',
      folder: `${TRESC}/kronika`,
      create: true,
      slug: '{{fields.data}}-{{fields.tytul}}',
      summary: '{{data}} — {{tytul}}',
      sortable_fields: { fields: ['data'], default: { field: 'data', direction: 'descending' } },
      media_folder: '/apps/web/public/uploads/kronika',
      public_folder: '/uploads/kronika',
      fields: [
        tekst('tytul', 'Tytuł'),
        data('data', 'Data'),
        {
          name: 'zdjecia',
          label: 'Zdjęcia',
          label_singular: 'Zdjęcie',
          widget: 'list',
          required: false,
          fields: [
            {
              name: 'plik',
              label: 'Zdjęcie',
              widget: 'image',
              // Także na polu — żeby zdjęcie nie trafiło do ogólnego /uploads/ (kontrola CI: scripts/sprawdz-zdjecia.mjs).
              media_folder: '/apps/web/public/uploads/kronika',
              public_folder: '/uploads/kronika',
            },
            tekst('opis', 'Opis (dla osób niewidomych)', false),
          ],
        },
        {
          name: 'zgoda_na_zdjecia',
          label: 'Zdjęcia — potwierdzenie (wymagane, gdy są zdjęcia)',
          widget: 'select',
          required: false,
          options: [
            { label: 'Na zdjęciach nie ma rozpoznawalnych dzieci', value: 'brak-rozpoznawalnych-dzieci' },
            {
              label: 'Rozpoznawalne dzieci — parafia ma pisemne zgody rodziców (formularz z Ochrony dzieci)',
              value: 'pisemne-zgody-rodzicow',
            },
          ],
        },
        { name: 'body', label: 'Treść', widget: 'richtext', required: false, editor_components: [] },
      ],
    },

    // ---------- Biuletyn ----------
    {
      name: 'biuletyn',
      label: 'Biuletyn „Lubianô”',
      label_singular: 'Numer biuletynu',
      folder: `${TRESC}/biuletyn`,
      extension: 'yml',
      format: 'yml',
      create: true,
      slug: '{{fields.data}}-nr-{{fields.numer}}',
      identifier_field: 'numer',
      summary: 'Nr {{numer}} ({{data}})',
      sortable_fields: { fields: ['data'], default: { field: 'data', direction: 'descending' } },
      media_folder: '/apps/web/public/uploads/biuletyn',
      public_folder: '/uploads/biuletyn',
      fields: [
        tekst('numer', 'Numer', true, 'np. 3/2026'),
        data('data', 'Data wydania'),
        {
          name: 'pdf',
          label: 'Plik PDF',
          widget: 'file',
          hint: 'Wersja internetowa (zdjęcia dzieci rozmyte). Po zapisie automat zmniejszy plik.',
          // Unikalna nazwa: nowy plik nie nadpisze starego numeru, a przeglądarki nie pokażą starej wersji z pamięci.
          media_libraries: {
            default: {
              config: {
                max_file_size: 52_428_800, // 50 MB — PDF prosto z drukarni; automat potem go odchudza
                filename_template: 'lubiano-nr-{{fields.numer}}-{{uuid_short}}',
              },
            },
          },
        },
        {
          name: 'okladka',
          label: 'Okładka (opcjonalnie)',
          widget: 'image',
          required: false,
          media_libraries: {
            default: { config: { filename_template: 'lubiano-nr-{{fields.numer}}-okladka-{{uuid_short}}' } },
          },
        },
        {
          name: 'spis_tresci',
          label: 'W numerze',
          label_singular: 'Pozycja',
          widget: 'list',
          required: false,
          field: { name: 'pozycja', label: 'Pozycja', widget: 'string' },
        },
      ],
    },

    // ---------- Grupy ----------
    {
      name: 'grupy',
      label: 'Duszpasterstwo i grupy',
      label_singular: 'Grupa',
      folder: `${TRESC}/grupy`,
      create: true,
      slug: '{{fields.nazwa}}',
      identifier_field: 'nazwa',
      sortable_fields: {
        fields: ['kolejnosc', 'nazwa'],
        default: { field: 'kolejnosc', direction: 'ascending' },
      },
      fields: [
        tekst('nazwa', 'Nazwa'),
        { name: 'kolejnosc', label: 'Kolejność', widget: 'number', value_type: 'int', default: 100 },
        tekst('spotkania', 'Spotkania (kiedy, gdzie)', false),
        tekst('opiekun', 'Opiekun', false),
        tekst('kontakt', 'Kontakt', false, 'Tylko za zgodą tej osoby'),
        { name: 'aktywna', label: 'Pokazuj na stronie', widget: 'boolean', default: true },
        { name: 'body', label: 'Opis', widget: 'richtext', required: false, editor_components: [] },
      ],
    },

    // ---------- Strony stałe ----------
    {
      name: 'strony',
      label: 'Strony stałe',
      label_singular: 'Strona',
      description: 'Historia, cmentarz, ochrona dzieci, polityka prywatności… Nowe strony dodaje wykonawca.',
      folder: `${TRESC}/strony`,
      create: false,
      delete: false,
      identifier_field: 'tytul',
      media_folder: '/apps/web/public/uploads/dokumenty',
      public_folder: '/uploads/dokumenty',
      fields: [
        tekst('tytul', 'Tytuł'),
        tekst('opis', 'Krótki opis (dla wyszukiwarek)', false),
        {
          name: 'dokumenty',
          label: 'Dokumenty do pobrania',
          label_singular: 'Dokument',
          widget: 'list',
          required: false,
          fields: [tekst('nazwa', 'Nazwa'), { name: 'plik', label: 'Plik', widget: 'file' }],
        },
        { name: 'body', label: 'Treść', widget: 'richtext', required: false },
      ],
    },

    // ---------- Ustawienia ----------
    {
      name: 'ustawienia',
      label: 'Ustawienia',
      description: 'Dane parafii, godziny Mszy, tematy ogłoszeń, proboszczowie, cmentarz.',
      files: [
        {
          name: 'parafia',
          label: 'Dane parafii i kontakt',
          file: `${TRESC}/ustawienia/parafia.yml`,
          fields: [
            tekst('nazwa', 'Nazwa'),
            tekst('nazwa_krotka', 'Nazwa krótka (nagłówek)'),
            tekst('miejscowosc', 'Miejscowość'),
            tekst('miejscowosc_miejscownik', 'Miejscowość — „w …”', true, 'np. Łubianie'),
            tekst('diecezja', 'Diecezja'),
            tekst('ulica', 'Ulica'),
            tekst('kod_miasto', 'Kod i miejscowość', true, 'np. 83-407 Łubiana'),
            tekst('telefon_komorkowy', 'Telefon komórkowy'),
            tekst('telefon_stacjonarny', 'Telefon stacjonarny'),
            tekst('email', 'E-mail'),
            tekst('proboszcz', 'Proboszcz'),
            { name: 'kancelaria', label: 'Godziny kancelarii', widget: 'text' },
            tekst('bank', 'Bank'),
            tekst('konto_pln', 'Konto PLN'),
            tekst('konto_eur', 'Konto EUR', false),
            tekst('dopisek_przelewu', 'Dopisek do przelewu', false),
            tekst('wplaty_online', 'Adres wpłat online', false),
          ],
        },
        {
          name: 'msze',
          label: 'Godziny Mszy',
          file: `${TRESC}/ustawienia/msze.yml`,
          fields: [
            {
              name: 'niedziele',
              label: 'Niedziele i święta',
              widget: 'list',
              field: godzina('godzina', 'Godzina'),
            },
            {
              name: 'dni_powszednie',
              label: 'Dni powszednie',
              widget: 'list',
              field: godzina('godzina', 'Godzina'),
            },
            { name: 'uwagi', label: 'Uwagi', widget: 'text', required: false },
          ],
        },
        {
          name: 'nabozenstwa',
          label: 'Nabożeństwa i sakramenty',
          file: `${TRESC}/ustawienia/nabozenstwa.yml`,
          fields: [
            {
              name: 'sekcje',
              label: 'Sekcje',
              label_singular: 'Sekcja',
              widget: 'list',
              summary: '{{fields.tytul}}',
              fields: [
                tekst('tytul', 'Tytuł sekcji', true, 'np. Nabożeństwa eucharystyczne'),
                {
                  name: 'pozycje',
                  label: 'Pozycje',
                  label_singular: 'Pozycja',
                  widget: 'list',
                  summary: '{{fields.nazwa}} — {{fields.kiedy}}',
                  fields: [
                    tekst('nazwa', 'Nazwa'),
                    tekst('kiedy', 'Kiedy', true, 'np. W każdą środę po wieczornej Mszy'),
                    tekst('opis', 'Opis', false),
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'tematy',
          label: 'Tematy ogłoszeń',
          file: `${TRESC}/ustawienia/tematy.yml`,
          fields: [
            {
              name: 'tematy',
              label: 'Tematy',
              label_singular: 'Temat',
              widget: 'list',
              summary: '{{fields.nazwa}}',
              hint: 'Zmiana nazwy nie gubi przypisań w starych ogłoszeniach.',
              fields: [
                { name: 'id', label: 'Identyfikator', widget: 'uuid', read_only: true },
                tekst('nazwa', 'Nazwa'),
              ],
            },
          ],
        },
        {
          name: 'duszpasterze',
          label: 'Proboszczowie',
          file: `${TRESC}/ustawienia/duszpasterze.yml`,
          fields: [
            {
              name: 'proboszczowie',
              label: 'Proboszczowie',
              label_singular: 'Proboszcz',
              widget: 'list',
              summary: '{{fields.imie_nazwisko}} ({{fields.od}}–{{fields.do}})',
              fields: [
                tekst('imie_nazwisko', 'Imię i nazwisko'),
                tekst('od', 'Od roku'),
                tekst('do', 'Do roku', false),
              ],
            },
          ],
        },
        {
          name: 'cmentarz',
          label: 'Cmentarz',
          file: `${TRESC}/ustawienia/cmentarz.yml`,
          fields: [
            tekst('wyszukiwarka_grobow', 'Adres wyszukiwarki grobów', false),
            { name: 'informacje', label: 'Informacje', widget: 'text', required: false },
          ],
        },
      ],
    },
  ],
};
