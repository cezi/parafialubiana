import { describe, expect, it } from 'vitest';
import { markdownBlok, markdownInline } from './markdown';

describe('markdownInline', () => {
  it('pogrubienie, kursywa, link', () => {
    expect(markdownInline('**Roraty** o *18.00*, [plan](/terminarz/)')).toBe(
      '<strong>Roraty</strong> o <em>18.00</em>, <a href="/terminarz/">plan</a>',
    );
  });

  it('link zewnętrzny dostaje rel="noopener"', () => {
    expect(markdownInline('[mapa](https://www.mogily.pl/lubiana)')).toBe(
      '<a href="https://www.mogily.pl/lubiana" rel="noopener">mapa</a>',
    );
  });

  it('surowy HTML i niebezpieczne linki są neutralizowane', () => {
    expect(markdownInline('<script>alert(1)</script> tekst')).not.toContain('<script>');
    expect(markdownInline('[x](javascript:alert(1))')).toBe('<a href="#">x</a>');
  });
});

describe('markdownBlok', () => {
  it('akapity', () => {
    expect(markdownBlok('Akapit 1\n\nAkapit 2')).toBe('<p>Akapit 1</p>\n<p>Akapit 2</p>\n');
  });
});
