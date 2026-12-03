import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('filtry tematów: z listy ogłoszeń do strony tematu i z powrotem', async ({ page }) => {
  await page.goto('/wzornik/ogloszenia/');
  const filtr = page.getByRole('navigation', { name: 'Tematy ogłoszeń' });
  await expect(filtr.getByRole('link', { name: 'Wszystkie' })).toHaveAttribute('aria-current', 'page');

  await filtr.getByRole('link', { name: /Dzieci i młodzież/ }).click();
  await expect(page).toHaveURL(/\/wzornik\/ogloszenia\/temat\/dzieci-i-mlodziez\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dzieci i młodzież');
  await expect(page.getByText(/Dekanalnego Dnia Młodzieży/)).toBeVisible();
  await expect(page.getByText(/Pielgrzyma/)).toHaveCount(0);

  await page.getByRole('link', { name: /Całe ogłoszenia z 22\.11\.2026/ }).click();
  await expect(page).toHaveURL(/\/wzornik\/ogloszenia\/#tydzien-2026-11-22$/);
});

test('punkt zachowuje numer z pełnych ogłoszeń', async ({ page }) => {
  await page.goto('/wzornik/ogloszenia/temat/dzieci-i-mlodziez/');
  await expect(page.locator('li.punkt[value="7"]')).toContainText('Dekanalnego Dnia Młodzieży');
});

for (const adres of ['/wzornik/ogloszenia/', '/wzornik/ogloszenia/temat/cmentarz/']) {
  test(`dostępność (axe): ${adres}`, async ({ page }) => {
    await page.goto(adres);
    const wynik = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const powazne = wynik.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(powazne.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}
