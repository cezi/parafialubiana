// Formularz Google: „Tematy ogłoszeń — lista startowa”.
// Uruchom w script.google.com (nowy projekt → wklej → uruchom createAnnouncementTopicsForm).
// Treść odpowiada decyzji D-15 (docs/DECYZJE.md) i liście TEMATY_STARTOWE (apps/web/src/lib/tematy.ts).

// ===== DO EDYCJI =====
const INTRO = [
  'Szanowny Księże Proboszczu,',
  '',
  'na nowej stronie przy każdym punkcie ogłoszeń będzie można zaznaczyć temat, np. „Dzieci i młodzież”. Parafianie wybiorą temat i zobaczą wszystkie ogłoszenia z nim związane, z kolejnych tygodni.',
  '',
  'Jak to wygląda (wersja poglądowa na prawdziwych ogłoszeniach): https://parafialubiana.parafialubiana.workers.dev/wzornik/ogloszenia/',
  '',
  'Prosimy o przejrzenie listy startowej: każdy temat można zostawić, usunąć albo zmienić mu nazwę. Na końcu można dopisać nowe tematy. Listę będzie można też później zmieniać samodzielnie w panelu strony.',
].join('\n');
const FORM_TITLE = 'Parafia Łubiana – tematy ogłoszeń: lista startowa';
const CONFIRMATION = 'Dziękujemy! Lista tematów zostanie przygotowana według odpowiedzi.';
const TEMATY = [
  'Msze i nabożeństwa',
  'Sakramenty',
  'Dzieci i młodzież',
  'Dzieła Miłosierdzia',
  'Cmentarz',
  'Kolekty i ofiary',
  'Wydarzenia',
  'Kolęda',
];
// =====================

function createAnnouncementTopicsForm() {
  const form = FormApp.create(FORM_TITLE);
  form.setDescription(INTRO);
  form.setConfirmationMessage(CONFIRMATION);
  form.setProgressBar(true);
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(true);
  const sheet = SpreadsheetApp.create(FORM_TITLE + ' (odpowiedzi)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  const section = (title, help) => form.addPageBreakItem().setTitle(title).setHelpText(help || '');
  const choice = (title, values, help, required) =>
    form.addMultipleChoiceItem().setTitle(title).setHelpText(help || '').setChoiceValues(values).setRequired(required !== false);
  const shortText = (title, help) => form.addTextItem().setTitle(title).setHelpText(help || '').setRequired(false);
  const note = (title, help) => form.addParagraphTextItem().setTitle(title).setHelpText(help || '').setRequired(false);

  // 1. Lista startowa
  section('1. Lista startowa tematów', 'Przy każdym temacie: zostawić, usunąć albo zmienić nazwę.');
  TEMATY.forEach((t) => {
    choice(t, ['Zostawić', 'Usunąć', 'Zmienić nazwę (wpisz poniżej)']);
    shortText(t + ' – nowa nazwa', 'Wypełnij tylko przy zmianie nazwy.');
  });

  // 2. Nowe tematy
  section('2. Nowe tematy', 'Tematy, których brakuje na liście.');
  note('Nowe tematy', 'Wpisz po jednym temacie w linii, np. „Pielgrzymki”. Krótkie nazwy (1–3 słowa) najlepiej mieszczą się na telefonie.');

  // 3. Wygląd
  section('3. Wygląd', 'Zobacz wersję poglądową — link we wstępie formularza.');
  choice('Czy pokazywać tematy pod każdym punktem ogłoszeń?', [
    'Tak – jak w wersji poglądowej',
    'Nie – tylko filtry nad ogłoszeniami',
  ]);
  choice('Czy przy temacie pokazywać liczbę ogłoszeń (np. „Cmentarz 2”)?', ['Tak', 'Nie']);

  // 4. Uwagi
  section('4. Uwagi', 'Dziękujemy!');
  note('Dodatkowe uwagi i sugestie');

  Logger.log('EDYCJA: ' + form.getEditUrl());
  Logger.log('DLA PARAFII: ' + form.getPublishedUrl());
  Logger.log('ARKUSZ: ' + sheet.getUrl());
}
