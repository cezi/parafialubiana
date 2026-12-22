import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('wzornik: komponenty, noindex, dostępność (axe)', async ({ page }) => {
  await page.goto('/wzornik/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByText('18:00', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Zadzwoń/ }).first()).toHaveAttribute(
    'href',
    'tel:+48511164621',
  );
  await expect(page.getByText('Odwołane')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Jan Przykładowy/ })).toBeVisible();
  await expect(page.getByText('zm. 20 grudnia 2026 r., w wieku 84 lat')).toBeVisible();

  const wynik = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const powazne = wynik.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(powazne.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
});

test('„Udostępnij” bez Web Share API kopiuje link i informuje o tym', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'uprawnienia schowka — Chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
  await page.goto('/wzornik/');
  await page.getByRole('button', { name: 'Udostępnij' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Skopiowano link' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('/wzornik/');
});

test('„Drukuj” otwiera okno wydruku', async ({ page }) => {
  await page.goto('/wzornik/');
  await page.evaluate(() => {
    (window as unknown as { wydrukowano: boolean }).wydrukowano = false;
    window.print = () => {
      (window as unknown as { wydrukowano: boolean }).wydrukowano = true;
    };
  });
  await page.getByRole('button', { name: 'Drukuj' }).click();
  expect(await page.evaluate(() => (window as unknown as { wydrukowano: boolean }).wydrukowano)).toBe(true);
});

test('„Dodaj do kalendarza” — plik .ics z poprawną godziną UTC', async ({ request }) => {
  const odp = await request.get('/wzornik/przyklad.ics');
  expect(odp.status()).toBe(200);
  const tresc = await odp.text();
  expect(tresc).toContain('BEGIN:VCALENDAR');
  expect(tresc).toContain('DTSTART:20261111T090000Z');
});
