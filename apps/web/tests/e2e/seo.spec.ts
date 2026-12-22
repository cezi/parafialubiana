// SEO (E2-8): mapa strony, robots.txt, Open Graph, dane strukturalne. Niezależne od konkretnych treści.
import { expect, test } from '@playwright/test';

test('sitemap.xml: same strony do indeksowania (200, bez noindex), bez wzornika i panelu', async ({
  request,
}) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const adresy = [...xml.matchAll(/<loc>https:\/\/parafialubiana\.pl(\/[^<]*)<\/loc>/g)].map((m) => m[1]!);
  expect(adresy).toContain('/');
  expect(adresy).toContain('/ogloszenia/');
  expect(adresy.some((a) => a.startsWith('/wzornik/') || a.startsWith('/admin/'))).toBe(false);
  for (const a of adresy) {
    const odp = await request.get(a);
    expect(odp.status(), a).toBe(200);
    expect(await odp.text(), a).not.toMatch(/<meta name="robots" content="noindex/);
  }
});

test('robots.txt wskazuje mapę strony i blokuje panel', async ({ request }) => {
  const txt = await (await request.get('/robots.txt')).text();
  expect(txt).toContain('Sitemap: https://parafialubiana.pl/sitemap.xml');
  expect(txt).toContain('Disallow: /admin/');
  expect(txt).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=no');
});

test('llms.txt: opis parafii i strony, bez intencji, nekrologów i Kroniki (D-16)', async ({ request }) => {
  const odp = await request.get('/llms.txt');
  expect(odp.ok()).toBe(true);
  const txt = await odp.text();
  expect(txt).toMatch(/^# Parafia /);
  expect(txt).toContain('https://parafialubiana.pl/ogloszenia/');
  expect(txt).toMatch(/Msze święte: w niedziele o \d/);
  expect(txt).not.toMatch(/intencje-mszalne|nekrologi|kronika/);
});

test('Open Graph i kanoniczny adres', async ({ page }) => {
  await page.goto('/ogloszenia/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://parafialubiana.pl/ogloszenia/',
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    'https://parafialubiana.pl/ogloszenia/',
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /^https:\/\/parafialubiana\.pl\//,
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{30,}/);
});

test('dane strukturalne: kościół na Start, wydarzenie w terminarzu', async ({ page }) => {
  const ld = async () =>
    JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  await page.goto('/');
  expect(await ld()).toMatchObject({ '@type': 'Church', address: { addressLocality: 'Łubiana' } });
  await page.goto('/terminarz/');
  const link = page.locator('main a[href^="/terminarz/"]:not([href*="miesiac"]):not([href$=".ics"])').first();
  test.skip((await link.count()) === 0, 'brak wydarzeń w terminarzu');
  await page.goto((await link.getAttribute('href'))!);
  const w = await ld();
  expect(w['@type']).toBe('Event');
  expect(w.startDate).toMatch(/^\d{4}-\d{2}-\d{2}/);
});
