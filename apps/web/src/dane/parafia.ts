// Dane parafii używane w nagłówku i stopce. Źródło: obecna strona (docs/migracja/inwentaryzacja-tresci.md).
// E2-1: przeniesienie do kolekcji `ustawienia` edytowanej w Sveltia CMS.

export const PARAFIA = {
  nazwa: 'Parafia św. Maksymiliana Marii Kolbego',
  nazwaKrotka: 'Parafia św. M. M. Kolbego',
  miejscowosc: 'Łubiana',
  miejscowoscMiejscownik: 'Łubianie', // „w Łubianie”
  diecezja: 'Diecezja Pelplińska',
  adres: { ulica: 'ul. Kościelna 6', kodMiasto: '83-407 Łubiana' },
  telefonKomorkowy: { wyswietlany: '511 164 621', href: 'tel:+48511164621' },
  telefonStacjonarny: { wyswietlany: '58 687 43 01', href: 'tel:+48586874301' },
  email: 'plubiana@diecezja-pelplin.pl',
  kontoPLN: '31 1160 2202 0000 0006 4220 4848',
  bank: 'Bank Millennium',
} as const;
