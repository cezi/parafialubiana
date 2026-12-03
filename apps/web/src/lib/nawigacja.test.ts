import { describe, expect, it } from 'vitest';
import { MENU_GLOWNE, ZAKLADKI, aktywnaWMenu, wszystkieAdresy } from './nawigacja';

describe('aktywnaWMenu', () => {
  it('Start tylko na stronie głównej', () => {
    expect(aktywnaWMenu(ZAKLADKI, '/')).toBe('/');
    expect(aktywnaWMenu(ZAKLADKI, '/ogloszenia/')).toBe('/ogloszenia/');
  });

  it('podstrona sekcji podświetla sekcję', () => {
    expect(aktywnaWMenu(ZAKLADKI, '/ogloszenia/2026-11-29/')).toBe('/ogloszenia/');
  });

  it('podstrony działu Parafia podświetlają „Parafia” w zakładkach', () => {
    expect(aktywnaWMenu(ZAKLADKI, '/cmentarz/')).toBe('/parafia/');
    expect(aktywnaWMenu(ZAKLADKI, '/kancelaria-parafialna/')).toBe('/parafia/');
    expect(aktywnaWMenu(ZAKLADKI, '/terminarz/')).toBe('/terminarz/');
  });

  it('w menu na komputerze Kancelaria podświetla tylko siebie (nie „Parafia”)', () => {
    expect(aktywnaWMenu(MENU_GLOWNE, '/kancelaria-parafialna/')).toBe('/kancelaria-parafialna/');
    expect(aktywnaWMenu(MENU_GLOWNE, '/cmentarz/')).toBe('/parafia/');
  });

  it('strona spoza nawigacji: brak aktywnej pozycji', () => {
    expect(aktywnaWMenu(ZAKLADKI, '/polityka-prywatnosci/')).toBeUndefined();
  });
});

describe('struktura nawigacji', () => {
  it('pasek zakładek ma 5 pozycji z ikonami (prototyp)', () => {
    expect(ZAKLADKI).toHaveLength(5);
    expect(ZAKLADKI.every((z) => z.ikona)).toBe(true);
  });

  it('adresy kończą się ukośnikiem (trailingSlash: always)', () => {
    for (const a of wszystkieAdresy()) expect(a).toMatch(/\/$/);
  });
});
