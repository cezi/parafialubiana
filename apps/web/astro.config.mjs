// @ts-check
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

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
  integrations: [mapaStrony()],
  // CSS zawsze w plikach (bez <style> w HTML) — pozwala na CSP style-src 'self' bez 'unsafe-inline' (public/_headers).
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Skrypty komponentów zawsze jako pliki (Astro domyślnie wstawia małe skrypty do HTML) — CSP script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
});
