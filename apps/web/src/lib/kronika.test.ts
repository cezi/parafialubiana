import { describe, expect, it } from 'vitest';
import { linkZgloszenia, zajawka } from './kronika';

describe('kronika', () => {
  it('zajawka bez Markdown, ucięta na słowie', () => {
    expect(zajawka('## Roraty\n\nDzieci **przyniosły** [lampiony](https://x.pl).')).toBe(
      'Roraty Dzieci przyniosły lampiony.',
    );
    const z = zajawka('słowo '.repeat(100), 30);
    expect(z.endsWith('…')).toBe(true);
    expect(z.length).toBeLessThanOrEqual(31);
    expect(zajawka(undefined)).toBe('');
  });
  it('link zgłoszenia: e-mail parafii, temat i adres wpisu zakodowane', () => {
    const l = linkZgloszenia(
      'plubiana@diecezja-pelplin.pl',
      'Roraty & lampiony',
      'https://parafialubiana.pl/kronika/a/',
    );
    expect(l.startsWith('mailto:plubiana@diecezja-pelplin.pl?subject=')).toBe(true);
    expect(decodeURIComponent(l)).toContain('Roraty & lampiony');
    expect(decodeURIComponent(l)).toContain('https://parafialubiana.pl/kronika/a/');
    expect(l).not.toMatch(/[ \n]/);
  });
});
