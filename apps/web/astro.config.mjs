// @ts-check
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AstroPWAIntegration } from '@vite-pwa/astro';
import { defineConfig } from 'astro/config';
import { plikiPowloki } from './scripts/pwa-powloka.mjs';

const SITE = 'https://parafialubiana.pl';

/**
 * sitemap.xml (E2-8) z faktycznie zbudowanych stron — bez zależności.
 * Pomija strony z <meta name="robots" content="noindex…"> (wzornik, „w przygotowaniu”), 404 i panel /admin/.
 * @returns {import('astro').AstroIntegration}
 */
function mapaStrony() {
  return {
    name: 'mapa-strony',
    hooks: {
      'astro:build:done': ({ dir, pages, logger }) => {
        const adresy = pages
          .map((p) => `/${p.pathname}`.replace(/\/+$/, '/') || '/')
          .filter((a) => a !== '/404/' && !a.startsWith('/admin/'))
          .filter((a) => {
            const plik = new URL(`.${a}index.html`, dir); // endpointy (np. .ics) nie mają index.html
            return (
              existsSync(plik) && !/<meta name="robots" content="noindex/.test(readFileSync(plik, 'utf8'))
            );
          })
          .sort();
        const xml =
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          adresy.map((a) => `  <url><loc>${SITE}${a}</loc></url>`).join('\n') +
          '\n</urlset>\n';
        writeFileSync(fileURLToPath(new URL('sitemap.xml', dir)), xml);
        logger.info(`sitemap.xml: ${adresy.length} adresów`);
      },
    },
  };
}

// Strona statyczna; adresy z ukośnikiem na końcu — zgodnie ze starymi adresami WordPress
// (np. /intencje-mszalne/), żeby uniknąć przekierowań (docs/migracja/inwentaryzacja-tresci.md).
export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    mapaStrony(),
    // Service worker (E3-2, D-03): własny src/sw.ts (buildSW — w fazie 2 dojdą powiadomienia push).
    // Manifest aplikacji jest statyczny (public/manifest.webmanifest, E3-1); rejestracja w Uklad.astro.
    AstroPWAIntegration({
      strategies: 'buildSW',
      filename: 'sw.js',
      manifest: false,
      injectRegister: false,
      buildSW: {
        swSrc: 'src/sw.ts',
        globPatterns: ['_astro/**/*.{js,css,woff2,webp,png,jpg,svg}', 'offline/index.html', 'favicon.svg'],
        // Z /_astro/ tylko pliki używane przez publiczne strony — bez panelu /admin/ (Sveltia, ok. 24 MB).
        manifestTransforms: [
          (wpisy) => {
            const powloka = plikiPowloki(fileURLToPath(new URL('./dist/', import.meta.url)));
            return {
              manifest: wpisy.filter((w) => !w.url.startsWith('_astro/') || powloka.has(`/${w.url}`)),
              warnings: [],
            };
          },
        ],
      },
    }),
  ],
  // CSS zawsze w plikach (bez <style> w HTML) — pozwala na CSP style-src 'self' bez 'unsafe-inline' (public/_headers).
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Skrypty komponentów zawsze jako pliki (Astro domyślnie wstawia małe skrypty do HTML) — CSP script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
});
