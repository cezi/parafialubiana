/// <reference lib="webworker" />
// Service worker (E3-2): strona działa bez internetu w zakresie tego, co już oglądano.
// Budowany przez @vite-pwa/astro (injectManifest, D-03); własny plik, bo w fazie 2 dojdą powiadomienia push.
//
// - Precache: tylko „powłoka” — CSS, JS, fonty i obrazy, do których odwołują się publiczne strony,
//   oraz strona /offline/ (lista w astro.config.mjs). Bez plików panelu /admin/ (Sveltia, ok. 24 MB).
// - Strony (HTML): najpierw sieć (aktualne ogłoszenia, intencje, „dziś”), bez sieci — ostatnio zapisana
//   wersja, a gdy jej brak — /offline/. Po instalacji zapisujemy od razu najważniejsze strony.
// - Zdjęcia (/uploads/, obrazy z /_astro/): z pamięci, w tle odświeżane; z limitem liczby i wieku.
// - PDF-y i panel /admin/ — zawsze z sieci (bez zapisu).
import { clientsClaim } from 'workbox-core';
import type { WorkboxPlugin } from 'workbox-core/types';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { warmStrategyCache } from 'workbox-recipes';
import { NavigationRoute, registerRoute, setCatchHandler } from 'workbox-routing';
import { NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: (string | { url: string; revision: string | null })[];
};

// Typy wtyczek Workboxa nie są zgodne z exactOptionalPropertyTypes (tsconfig strictest) — działają poprawnie.
const wtyczki = (...lista: object[]) => lista as WorkboxPlugin[];

const CACHE_STRONY = 'strony'; // czyta go też strona /offline/ (lista zapisanych stron)
const STRONA_OFFLINE = '/offline/index.html'; // klucz w precache (plik, nie katalog)
/** Zapisywane od razu po instalacji — dostępne offline, nawet jeśli ich jeszcze nie otwierano. */
const STRONY_NA_START = [
  '/',
  '/ogloszenia/',
  '/intencje-mszalne/',
  '/nabozenstwa/',
  '/kancelaria-parafialna/',
];

// Nowa wersja nie włącza się sama (E3-4): czeka, a strona pokazuje „Dostępna nowa wersja — Odśwież”
// (src/lib/aktualizacje.ts). Kliknięcie wysyła SKIP_WAITING. Bez kliknięcia — przy następnym otwarciu aplikacji.
self.addEventListener('message', (zdarzenie) => {
  if ((zdarzenie.data as { type?: string } | null)?.type === 'SKIP_WAITING') void self.skipWaiting();
});
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

const strony = new NetworkFirst({
  cacheName: CACHE_STRONY,
  networkTimeoutSeconds: 4,
  plugins: wtyczki(
    new CacheableResponsePlugin({ statuses: [200] }),
    new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 60 * 24 * 3600 }),
  ),
});
registerRoute(new NavigationRoute(strony, { denylist: [/^\/admin\//, /\.(pdf|ics|xml|txt)$/] }));
warmStrategyCache({ urls: STRONY_NA_START, strategy: strony });

registerRoute(
  ({ url, request, sameOrigin }) =>
    sameOrigin &&
    request.destination === 'image' &&
    (url.pathname.startsWith('/uploads/') || url.pathname.startsWith('/_astro/')),
  new StaleWhileRevalidate({
    cacheName: 'zdjecia',
    plugins: wtyczki(
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 24 * 3600, purgeOnQuotaError: true }),
    ),
  }),
);

// Strona bez sieci i bez zapisanej wersji → /offline/ (z precache).
setCatchHandler(async ({ request }) => {
  if (request.mode === 'navigate') {
    return (await matchPrecache(STRONA_OFFLINE)) ?? Response.error();
  }
  return Response.error();
});
