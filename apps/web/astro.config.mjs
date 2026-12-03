// @ts-check
import { defineConfig } from 'astro/config';

// Strona statyczna; adresy z ukośnikiem na końcu — zgodnie ze starymi adresami WordPress
// (np. /intencje-mszalne/), żeby uniknąć przekierowań (docs/migracja/inwentaryzacja-tresci.md).
export default defineConfig({
  site: 'https://parafialubiana.pl',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
