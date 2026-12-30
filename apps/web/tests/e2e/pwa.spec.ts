// PWA (E3-1): manifest, ikony, znaczniki w <head>. Instalacja: Android/Chrome, Edge, iOS „Do ekranu początkowego”.
// E3-2: service worker — precache bez panelu, strony offline, strona /offline/.
import { expect, test } from '@playwright/test';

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
