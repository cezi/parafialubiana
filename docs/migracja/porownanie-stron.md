# Porównanie stron: dotychczasowa strona (WordPress) → nowa strona parafii

**Stan:** 2026-12-23 · **Zadanie:** E2-7 · **Do akceptacji przez:** Księdza Proboszcza
**Nowa strona (wersja robocza):** https://parafialubiana.parafialubiana.workers.dev — po akceptacji i przeniesieniu domeny (E5-6) będzie pod adresem parafialubiana.pl.

## 1. Strona po stronie

| Dotychczas (parafialubiana.pl) | Nowa strona | Co się zmieniło |
|---|---|---|
| Strona główna = Ogłoszenia parafialne | [Start](https://parafialubiana.parafialubiana.workers.dev/) + [Ogłoszenia](https://parafialubiana.parafialubiana.workers.dev/ogloszenia/) | Start: najbliższa Msza, porządek Mszy, najnowsze ogłoszenia, nadchodzące wydarzenia, kontakt, konta. Ogłoszenia mają **archiwum** (dotąd każda niedziela nadpisywała poprzednią) i filtry tematów. Plakat ze strony głównej nie jest przenoszony (ustalenie z 25.11). |
| Intencje mszalne | [Intencje](https://parafialubiana.parafialubiana.workers.dev/intencje-mszalne/) | Bieżący i następny tydzień; za osoby żyjące — tylko imię (D-16). |
| Nabożeństwa | [Msze i nabożeństwa](https://parafialubiana.parafialubiana.workers.dev/nabozenstwa/) | Ta sama treść, uporządkowana w sekcje; stałe nabożeństwa także w terminarzu. |
| Kancelaria parafialna | [Kancelaria i kontakt](https://parafialubiana.parafialubiana.workers.dev/kancelaria-parafialna/) | Godziny, telefony, adres z przyciskiem do Map Google, konta, wpłaty online; klauzula RODO bez zmian treści. |
| Kontakt (`/z-zycia-kosciola/`) | [Kancelaria i kontakt](https://parafialubiana.parafialubiana.workers.dev/kancelaria-parafialna/) | Dane były zdublowane — jedna strona; stary adres przekierowuje. |
| Duszpasterstwo | [Duszpasterstwo i grupy](https://parafialubiana.parafialubiana.workers.dev/duszpasterstwo/) + [Terminarz](https://parafialubiana.parafialubiana.workers.dev/terminarz/) | „Otwarte drzwi” — grupa z opisem, Msza w II niedzielę w terminarzu. |
| Grupy | [Duszpasterstwo i grupy](https://parafialubiana.parafialubiana.workers.dev/duszpasterstwo/) | Lista grup wg odpowiedzi z 25.11. **Opisy grup — czekamy na Księdza Proboszcza.** |
| Historia parafii | [Historia parafii](https://parafialubiana.parafialubiana.workers.dev/historia-parafii/) + [Duszpasterze](https://parafialubiana.parafialubiana.workers.dev/duszpasterze/) | Pełny tekst bez zmian + kalendarium, lista proboszczów, zdjęcie kościoła. |
| Ochrona dzieci i młodzieży | [Ochrona dzieci i młodzieży](https://parafialubiana.parafialubiana.workers.dev/ochrona-dzieci-i-mlodziezy/) | Nowe: podpisane Standardy (PDF), wersja dla dzieci, formularze, delegaci Biskupa, telefony zaufania. Z preambuły Wytycznych cytujemy pierwszy akapit. |
| Regulamin cmentarza | [Nasz Cmentarz](https://parafialubiana.parafialubiana.workers.dev/cmentarz/) | Regulamin w całości, **bez godzin otwarcia i bez opłat** (ustalenie z 25.11 — cmentarz jest otwarty). |
| Galerie (60 wpisów) | [Kronika parafii](https://parafialubiana.parafialubiana.workers.dev/kronika/) | Zdjęć nie przenosimy (D-10) — archiwum ZIP dla parafii; stare adresy galerii prowadzą do Kroniki. Nowe wpisy dodaje Ksiądz Proboszcz. |
| — | [Terminarz](https://parafialubiana.parafialubiana.workers.dev/terminarz/), [Nekrologi](https://parafialubiana.parafialubiana.workers.dev/nekrologi/), [Polityka prywatności](https://parafialubiana.parafialubiana.workers.dev/polityka-prywatnosci/) | Nowe działy. |

Wszystkie dotychczasowe adresy działają dalej — bez zmian albo z przekierowaniem 301 ([`_redirects`](../../apps/web/public/_redirects)).

## 2. Porównanie treści (automatyczne)

Skrypt [`migration/porownanie.mjs`](../../migration/porownanie.mjs) (`npm run porownanie` w `migration/` po zbudowaniu strony) sprawdza każde zdanie ze starej strony: czy co najmniej 80% jego słów jest na odpowiedniej nowej stronie.

| Strona WordPress | Nowe strony | Zdania obecne | Uwagi |
|---|---|---|---|
| `/nabozenstwa/` | `/nabozenstwa/` | 13/16 (81%) | 3 — inne sformułowanie, treść jest (niżej) |
| `/kancelaria-parafialna/` | `/kancelaria-parafialna/`, `/polityka-prywatnosci/` | 15/16 (94%) | 1 — inny zapis tytułu Proboszcza |
| `/z-zycia-kosciola/` | `/kancelaria-parafialna/`, `/` | 4/6 (67%) | 2 — inny zapis telefonu i etykiety konta |
| `/duszpasterstwo/` | `/duszpasterstwo/`, terminarz | 1/2 (50%) | 1 — inne sformułowanie |
| `/grupy/` | `/duszpasterstwo/` | 1/1 (100%) | komplet |
| `/historia-parafii/` | `/historia-parafii/`, `/duszpasterze/` | 68/68 (100%) | komplet |
| `/regulamin-cmentarza-parafialnego/` | `/cmentarz/` | 123/128 (96%) | 5 — celowo pominięte godziny i opłaty |
| `/ochrona-dzieci-i-mlodziezy/` | `/ochrona-dzieci-i-mlodziezy/` | 5/13 (38%) | drugi akapit preambuły pominięty; „osoba pierwszego kontaktu” → „osoba zaufana”; **telefon — patrz pkt 4** |
| `/ogloszenia-parafialne/` | `/`, `/ogloszenia/` | 6/25 (24%) | treść tygodniowa (wprowadza redaktor); godziny Mszy i konta — są |
| `/intencje-mszalne/` | `/intencje-mszalne/` | 2/33 (6%) | treść tygodniowa (wprowadza redaktor) |

### Zdania oznaczone do sprawdzenia — wyjaśnienie

| Strona | Zdanie ze starej strony | Na nowej stronie |
|---|---|---|
| Nabożeństwa | Msze Święte z udziałem osób niepełnosprawnych i ich rodzin w każdą 2 niedzielę miesiąca o 13.45 | „Msze Święte z udziałem osób z niepełnosprawnościami — Grupa integracyjna »Otwarte drzwi«, w każdą II niedzielę miesiąca” |
| Nabożeństwa | Sakrament małżeństwa – przez cały rok z wyłączeniem okresu Adwentu i Wielkiego Postu | „Przez cały rok, z wyjątkiem Adwentu i Wielkiego Postu” |
| Nabożeństwa | Załatwianie formalności przedślubnych najpóźniej na 3 miesiące przed ślubem | „Formalności przedślubne najpóźniej 3 miesiące przed ślubem” |
| Kancelaria | Ksiądz Proboszcz Wojciech Węckowski | „ks. kan. dr Wojciech Węckowski” |
| Kontakt | +48 511 164 621 · „Nr konta parafialnego w Banku Millennium” | „511 164 621” · „Bank Millennium” + numery kont |
| Duszpasterstwo | Msze Święte w każdą II niedzielę miesiąca o godz. 13.45 | terminarz: „Msza z grupą »Otwarte drzwi«”, II niedziela miesiąca, 13:45 |
| Cmentarz | godziny otwarcia (§2 ust. 1), opłaty 35 zł (§3 ust. 2), zmiana opłat aneksem | **celowo pominięte** — w regulaminie na stronie adnotacje „punkt o godzinach otwarcia pominięty” i „wysokość opłat — informacja w kancelarii” |

## 3. Pliki ze starej strony

| Plik | Decyzja |
|---|---|
| Plakat `A4_uzdr_lubiana.png` (strona główna) | nie przenosimy (25.11) |
| Grafika `ochrona-dzieci-300x232.jpg` | nie przenosimy — zamiast niej dokumenty i telefony |
| PDF „zdjecie_grupowe_2023” (w mediach kancelarii) | nie publikujemy — zdjęcie osób; zostaje w archiwum ZIP |
| PDF „Załącznik nr 1 — List Prezydium KEP ws. edukacji zdrowotnej” (ogłoszenia) | nie przenosimy — załącznik do dawnego ogłoszenia; w razie potrzeby redaktor doda go do ogłoszenia |
| Zdjęcia galerii (1638) | nie publikujemy (D-10) — archiwum ZIP przed wyłączeniem WordPressa |

## 4. Do potwierdzenia przez parafię

1. **Telefon osoby zaufanej, p. Jolanty Nakielskiej.** Stara strona: **606** 147 119. Formularz materiałów od parafii (listopad, „wymaga zmiany”): **696** 147 119 — ten numer jest na nowej stronie i w podpisanych standardach. Proszę potwierdzić, który jest właściwy.
2. **Opisy grup** — nadal czekamy.
3. Przy starcie redaktor wprowadza **bieżący tydzień ogłoszeń i intencji** (instrukcja redaktora, E5-8).

## 5. Akceptacja

- [ ] Ksiądz Proboszcz przejrzał nową stronę i akceptuje przeniesienie treści (data: ____________)
