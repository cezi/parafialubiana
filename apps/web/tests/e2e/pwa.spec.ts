// PWA (E3-1): manifest, ikony, znaczniki w <head>. Instalacja: Android/Chrome, Edge, iOS „Do ekranu początkowego”.
// E3-2: service worker — precache bez panelu, strony offline, strona /offline/.
// E3-3: baner instalacji (iPhone: instrukcja; Android: okienko przeglądarki), blok w stopce, /aplikacja/.
// E3-4: komunikat o nowej wersji (czekający service worker) i o starej treści po długim czasie w tle.
import { readFileSync, writeFileSync } from 'node:fs';
import { devices, expect, test } from '@playwright/test';

/** Wymiary obrazu PNG z nagłówka IHDR. */
const wymiaryPng = (b: Buffer) => ({ szer: b.readUInt32BE(16), wys: b.readUInt32BE(20) });

interface Ikona {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

test('manifest: nazwa, zakres, kolory, ikony any + maskable 192/512, skróty', async ({ request }) => {
  const odp = await request.get('/manifest.webmanifest');
  expect(odp.status()).toBe(200);
  const m = (await odp.json()) as {
    name: string;
    short_name: string;
    start_url: string;
    scope: string;
    display: string;
    lang: string;
    theme_color: string;
    background_color: string;
    icons: Ikona[];
    shortcuts: { short_name: string; url: string; icons: Ikona[] }[];
  };
  expect(m.name).toContain('Łubian');
  expect(m.short_name.length).toBeLessThanOrEqual(15); // mieści się pod ikoną na ekranie telefonu
  expect(m).toMatchObject({ start_url: '/', scope: '/', display: 'standalone', lang: 'pl' });
  expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
  expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);

  for (const purpose of ['any', 'maskable'])
    for (const rozmiar of ['192x192', '512x512'])
      expect(
        m.icons.some((i) => i.purpose === purpose && i.sizes === rozmiar),
        `${purpose} ${rozmiar}`,
      ).toBe(true);

  expect(m.shortcuts.map((s) => s.url)).toEqual(['/ogloszenia/', '/intencje-mszalne/']);
  const ikony = [...m.icons, ...m.shortcuts.flatMap((s) => s.icons)];
  for (const i of ikony) {
    const plik = await request.get(i.src);
    expect(plik.status(), i.src).toBe(200);
    expect(plik.headers()['content-type'], i.src).toContain('image/png');
    const [szer, wys] = i.sizes.split('x').map(Number);
    expect(wymiaryPng(await plik.body()), i.src).toEqual({ szer, wys });
  }
  for (const s of m.shortcuts) expect((await request.get(s.url)).status(), s.url).toBe(200);
});

test('<head>: manifest, favicony, ikona Apple; panel bez manifestu', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', /^#/);
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
    'content',
    'Parafia Łubiana',
  );
  for (const href of ['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png']) {
    await expect(page.locator(`link[href="${href}"]`)).toHaveCount(1);
    expect((await request.get(href)).status(), href).toBe(200);
  }
  expect(wymiaryPng(await (await request.get('/apple-touch-icon.png')).body())).toEqual({
    szer: 180,
    wys: 180,
  });

  const panel = await (await request.get('/admin/')).text();
  expect(panel).not.toContain('rel="manifest"');
});

test('service worker: precache bez plików panelu /admin/', async ({ request }) => {
  const odp = await request.get('/sw.js');
  expect(odp.status()).toBe(200);
  const sw = await odp.text();
  expect(sw).toContain('offline/index.html');
  // Fragmenty Sveltii (panel) — nie mogą trafić do precache (ok. 24 MB).
  expect(sw).not.toMatch(/pdf-worker|heic_dec|svgo\.browser/);
  const wpisy = sw.match(/revision:/g) ?? [];
  expect(wpisy.length).toBeGreaterThan(10);
  expect(wpisy.length).toBeLessThan(150);
});

test('offline: zapisane strony działają z banerem, niezapisane → strona /offline/', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Po instalacji service worker zapisuje od razu najważniejsze strony (m.in. ogłoszenia).
  await expect
    .poll(
      () =>
        page.evaluate(async () =>
          (await (await caches.open('strony')).keys()).map((z) => new URL(z.url).pathname),
        ),
      { timeout: 15_000 },
    )
    .toContain('/ogloszenia/');

  await context.setOffline(true);
  await page.goto('/ogloszenia/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Brak internetu' })).toBeVisible();

  await page.goto('/cmentarz/');
  await expect(page.getByRole('heading', { level: 1, name: 'Brak połączenia z internetem' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ogłoszenia/ }).last()).toBeVisible();
  await context.setOffline(false);
});

test('instalacja: iPhone — baner prowadzi do instrukcji, „×” ukrywa go na stałe', async ({
  browser,
  baseURL,
}) => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], baseURL: baseURL! });
  // Chromium (udający iPhone'a) sam zgłasza „beforeinstallprompt” — prawdziwy iPhone nie; blokujemy jak na iOS.
  await ctx.addInitScript(() =>
    window.addEventListener('beforeinstallprompt', (z) => z.stopImmediatePropagation(), true),
  );
  const page = await ctx.newPage();
  await page.goto('/');
  const baner = page.locator('[data-instalacja-baner]');
  await expect(baner).toBeVisible();
  await baner.getByRole('link', { name: 'Zainstaluj' }).click();
  await expect(page).toHaveURL(/\/aplikacja\/#iphone$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Aplikacja parafii' })).toBeVisible();
  // Rozwinięta tylko instrukcja dla iPhone'a
  await expect(page.locator('details[open]')).toHaveCount(1);
  await expect(page.locator('details[open]')).toHaveAttribute('id', 'iphone');
  await page.goto('/');
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await expect(baner).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Stały porządek Mszy' })).toBeVisible();
  await expect(baner).toBeHidden();
  await ctx.close();
});

test('instalacja: Android — „Zainstaluj” otwiera okienko przeglądarki', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], baseURL: baseURL! });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Stały porządek Mszy' })).toBeVisible();
  await page.evaluate(() => {
    const z = new Event('beforeinstallprompt', { cancelable: true }) as Event & Record<string, unknown>;
    z['prompt'] = async () => {
      (window as unknown as { okienko: boolean }).okienko = true;
    };
    z['userChoice'] = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(z);
  });
  const baner = page.locator('[data-instalacja-baner]');
  await expect(baner).toBeVisible();
  await baner.getByRole('link', { name: 'Zainstaluj' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { okienko?: boolean }).okienko))
    .toBe(true);
  await expect(page).toHaveURL(/\/$/);
  await ctx.close();
});

test('instalacja: w zainstalowanej aplikacji bez banera i bloku w stopce', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], baseURL: baseURL! });
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Stały porządek Mszy' })).toBeVisible();
  await expect(page.locator('[data-instalacja-baner]')).toBeHidden();
  await expect(page.locator('[data-instalacja-blok]')).toBeHidden();
  await page.goto('/aplikacja/');
  await expect(page.getByText('Aplikacja jest zainstalowana na tym urządzeniu.')).toBeVisible();
  await ctx.close();
});

test('aktualizacja: nowa wersja czeka na „Odśwież”, potem przejmuje stronę', async ({ page }, info) => {
  // Zmienia plik dist/sw.js — tylko w jednym projekcie, żeby dwa procesy nie podmieniały go naraz.
  test.skip(info.project.name !== 'komputer', 'podmiana dist/sw.js — jeden projekt');
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const pasek = page.locator('[data-aktualizacja]');
  await expect(pasek).toBeHidden();

  // „Nowe wdrożenie”: inny /sw.js (jeden znak w rewizji — ta sama długość, serwer podglądu pamięta rozmiary plików)
  const plik = 'dist/sw.js';
  const oryginal = readFileSync(plik, 'utf8');
  const zmieniony = oryginal.replace(/revision:[`"']([0-9a-f])/, (_, z: string) =>
    _.replace(z, z === '0' ? '1' : '0'),
  );
  expect(zmieniony).not.toBe(oryginal);
  writeFileSync(plik, zmieniony);
  try {
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update();
    });
    await expect(pasek).toBeVisible();
    await expect(pasek).toContainText('Dostępna nowa wersja strony.');
    // Nowa wersja czeka — nie włączyła się sama
    expect(
      await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting),
    ).toBe(true);
    await Promise.all([page.waitForEvent('load'), pasek.getByRole('button', { name: 'Odśwież' }).click()]);
    await expect
      .poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting))
      .toBe(false);
    await expect(pasek).toBeHidden();
  } finally {
    writeFileSync(plik, oryginal);
  }
});

test('aktualizacja: po kilku godzinach w tle — propozycja odświeżenia', async ({ page }) => {
  await page.clock.install();
  await page.goto('/ogloszenia/');
  const pasek = page.locator('[data-aktualizacja]');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(pasek).toBeHidden();
  await page.clock.fastForward('07:00:00');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(pasek).toContainText('Treść strony mogła się zmienić.');
  await pasek.getByRole('button', { name: 'Zamknij' }).click();
  await expect(pasek).toBeHidden();
});
