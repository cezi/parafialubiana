// Przykładowe dane do wersji poglądowej tematów (/wzornik/ogloszenia/). Treść: publiczne ogłoszenia parafii
// (22.11.2026 — obecna strona; 1.11.2026 — prototyp). Tematy przypisane na próbę, do akceptacji parafii.
import type { Tydzien } from '../lib/tematy';

export const PRZYKLAD_OGLOSZENIA: Tydzien[] = [
  {
    data: '2026-11-22',
    tytul: 'Uroczystość Jezusa Chrystusa Króla Wszechświata',
    punkty: [
      {
        tresc: 'Dzisiaj ostatnia niedziela w roku liturgicznym. Za tydzień rozpoczynamy czas Adwentu.',
        tematy: ['msze-i-nabozenstwa'],
      },
      {
        tresc: 'Wczoraj, w sobotę pięciu naszych ministrantów przyjęło promocję lektoratu.',
        tematy: ['dzieci-i-mlodziez'],
      },
      {
        tresc:
          'W tym tygodniu wspominamy: we wtorek św. Andrzeja Dung-Lac i Towarzyszy, męczenników z Wietnamu, w środę św. Katarzynę Aleksandryjską.',
        tematy: ['msze-i-nabozenstwa'],
      },
      {
        tresc: 'W poniedziałek wystawienie Najświętszego Sakramentu i modlitwa indywidualna o godz. 16.30.',
        tematy: ['msze-i-nabozenstwa'],
      },
      { tresc: 'W środę nowenna do Matki Bożej Nieustającej Pomocy.', tematy: ['msze-i-nabozenstwa'] },
      { tresc: 'Zachęcam do przekazania jeszcze wypominek rocznych.', tematy: ['msze-i-nabozenstwa'] },
      {
        tresc:
          'W ramach Dekanalnego Dnia Młodzieży w tę niedzielę o godz. 14.00 zapraszamy wszystkich młodych, a szczególnie młodzież przygotowującą się do bierzmowania, na wspólne świętowanie do parafii Świętej Trójcy w Kościerzynie.',
        tematy: ['dzieci-i-mlodziez', 'wydarzenia'],
      },
      {
        tresc:
          'W środę zapraszam do plebanii na godz. 19.00 grupę osób zaangażowanych w „Standardy ochrony małoletnich w parafii”.',
      },
      {
        tresc:
          'Od przyszłego tygodnia będzie możliwość nabycia u Pana Organisty opłatków oraz świec Caritas. Małe świece są w cenie po 13 zł, duże po 25 zł.',
        tematy: ['dziela-milosierdzia', 'kolekty-i-ofiary'],
      },
      { tresc: 'Dzisiaj można nabyć już zdrapki adwentowe w cenie 5 zł.', tematy: ['dzieci-i-mlodziez'] },
      { tresc: 'Zachęcam do zapoznania się z najnowszym numerem „Pielgrzyma”.' },
      { tresc: 'Wszystkim solenizantom i jubilatom tego tygodnia życzę wielu łask Bożych.' },
    ],
  },
  {
    data: '2026-11-01',
    tytul: 'Uroczystość Wszystkich Świętych',
    punkty: [
      {
        tresc:
          'Msze Święte dzisiaj o 8.30 i 11.00. O 13.00 procesja na cmentarzu z kazaniem. Podczas kazania będzie zbierana kolekta na rzecz utrzymania cmentarza.',
        tematy: ['msze-i-nabozenstwa', 'cmentarz', 'kolekty-i-ofiary'],
      },
      {
        tresc:
          'Jutro wspomnienie wszystkich naszych zmarłych. Msze Święte o godz. 8.30, 10.00, 17.00 i 18.00. Wystawienie Najświętszego Sakramentu o 16.30.',
        tematy: ['msze-i-nabozenstwa'],
      },
      {
        tresc:
          'Zachęcam do przekazania nazwisk osób zmarłych na tzw. wypominki, które umieszczamy w skarbonce pod chórem.',
        tematy: ['msze-i-nabozenstwa', 'cmentarz'],
      },
      {
        tresc:
          'W tym tygodniu przypadają dni eucharystyczne: I czwartek miesiąca, I piątek z możliwością przystąpienia do spowiedzi świętej od godz. 15.30.',
        tematy: ['msze-i-nabozenstwa', 'sakramenty'],
      },
      {
        tresc:
          'W przyszłą niedzielę spotkanie z rodzicami dzieci pierwszokomunijnych po Mszy Świętej o godz. 11.00.',
        tematy: ['dzieci-i-mlodziez', 'sakramenty'],
      },
      {
        tresc:
          'W przyszłą niedzielę Msza Święta o godz. 13.45 z udziałem osób z niepełnosprawnościami i ich rodzin.',
        tematy: ['msze-i-nabozenstwa'],
      },
      { tresc: 'W przyszłą niedzielę kolekta inwestycyjna.', tematy: ['kolekty-i-ofiary'] },
      {
        tresc:
          'W przyszłą niedzielę przypada Dzień Modlitwy i Solidarności z Kościołem Prześladowanym. Będzie możliwość złożenia ofiary na rzecz chrześcijan prześladowanych w Pakistanie.',
        tematy: ['kolekty-i-ofiary', 'dziela-milosierdzia'],
      },
      { tresc: 'Wszystkim solenizantom i jubilatom tego tygodnia życzę wielu łask Bożych.' },
    ],
  },
];
