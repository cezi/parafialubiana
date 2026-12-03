// @ts-check
import { defineConfig } from 'astro/config';

// Strona statyczna; adresy z ukośnikiem na końcu — zgodnie ze starymi adresami WordPress
// (np. /intencje-mszalne/), żeby uniknąć przekierowań (docs/migracja/inwentaryzacja-tresci.md).
export default defineConfig({
  site: 'https://parafialubiana.pl',
  output: 'static',
  trailingSlash: 'always',
  // CSS zawsze w plikach (bez <style> w HTML) — pozwala na CSP style-src 'self' bez 'unsafe-inline' (public/_headers).
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Skrypty komponentów zawsze jako pliki (Astro domyślnie wstawia małe skrypty do HTML) — CSP script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
});
