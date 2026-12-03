import { expect, test } from '@playwright/test';

test('strona startowa: tytuł, język, kontakt, brak błędów w konsoli', async ({ page }) => {
  const bledy: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') bledy.push(m.text());
  });
  page.on('pageerror', (e) => bledy.push(e.message));

  await page.goto('/');
  await expect(page).toHaveTitle(/Parafia św\. Maksymiliana Marii Kolbego/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: '511 164 621' })).toHaveAttribute(
    'href',
    'tel:+48511164621',
  );
  expect(bledy).toEqual([]);
});

test('fonty i zasoby tylko z naszej domeny (bez Google Fonts — RODO)', async ({ page, baseURL }) => {
  const obce: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.origin !== new URL(baseURL!).origin) obce.push(u.href);
  });

  await page.goto('/');
  // Wymuś pobranie obu krojów z polskimi znakami (przeglądarka ładuje fonty leniwie) i sprawdź, że się udało.
  const fonty = await page.evaluate(async () => ({
    szeryf: (await document.fonts.load('500 16px "EB Garamond Variable"', 'Łąka żółć')).length > 0,
    bezszeryf: (await document.fonts.load('400 16px "Instrument Sans Variable"', 'Łąka żółć')).length > 0,
  }));

  expect(fonty).toEqual({ szeryf: true, bezszeryf: true });
  expect(obce).toEqual([]);
  // Nagłówek w kroju szeryfowym z tokenów
  await expect(page.locator('h1')).toHaveCSS('font-family', /EB Garamond Variable/);
});
