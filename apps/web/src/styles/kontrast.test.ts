// Kryterium E1-2: kontrast WCAG 2.2 AA dla wszystkich par kolorów używanych do tekstu.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('./tokeny.css', import.meta.url)), 'utf8');
const kolory = Object.fromEntries(
  [...css.matchAll(/--(kolor-[a-z0-9-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]),
) as Record<string, string>;

function luminancja(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function kontrast(a: string, b: string): number {
  const [j, c] = [luminancja(a), luminancja(b)].sort((x, y) => y - x) as [number, number];
  return (j + 0.05) / (c + 0.05);
}

const TEKST = 4.5; // zwykły tekst (WCAG 1.4.3)
const TLA = ['kolor-tlo', 'kolor-powierzchnia', 'kolor-powierzchnia-2'];

// [kolor tekstu, tło, minimalny kontrast]
const PARY: [string, string, number][] = [
  ...TLA.map((t): [string, string, number] => ['kolor-tekst', t, TEKST]),
  ...TLA.map((t): [string, string, number] => ['kolor-tekst-drugorzedny', t, TEKST]),
  ...TLA.map((t): [string, string, number] => ['kolor-akcent', t, TEKST]),
  ...TLA.map((t): [string, string, number] => ['kolor-akcent-ciemny', t, TEKST]),
  ['kolor-na-akcencie', 'kolor-akcent', TEKST],
  ['kolor-na-akcencie', 'kolor-akcent-ciemny', TEKST],
  ['kolor-sukces', 'kolor-powierzchnia', TEKST],
];

describe('kontrast WCAG AA (tokeny.css)', () => {
  it('wszystkie kolory z par są zdefiniowane', () => {
    for (const [a, b] of PARY) {
      expect(kolory[a], a).toBeDefined();
      expect(kolory[b], b).toBeDefined();
    }
  });

  it.each(PARY)('%s na %s ≥ %d:1', (tekst, tlo, min) => {
    expect(kontrast(kolory[tekst]!, kolory[tlo]!)).toBeGreaterThanOrEqual(min);
  });
});
