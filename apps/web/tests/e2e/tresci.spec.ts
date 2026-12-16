// Strony z treściami z panelu (E2-3, E2-11). Testy nie zależą od konkretnej treści — Proboszcz ją zmienia.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('strona główna: porządek Mszy, ogłoszenia, kontakt, ochrona dzieci, ofiary', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Stały porządek Mszy' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ogłoszenia parafialne' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kontakt z parafią' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: /Przejdź/ })).toHaveAttribute(
    'href',
    '/ochrona-dzieci-i-mlodziezy/',
  );
  await expect(page.getByRole('heading', { name: 'Ofiary na rzecz parafii' })).toBeVisible();
});

test('ogłoszenia: filtr tematu → strona tematu → całe ogłoszenia tygodnia', async ({ page }) => {
  await page.goto('/ogloszenia/');
  await expect(page.getByRole('heading', { level: 1, name: 'Ogłoszenia parafialne' })).toBeVisible();
  await expect(page.locator('article li.punkt').first()).toBeVisible();

  const filtr = page.getByRole('navigation', { name: 'Tematy ogłoszeń' });
  test.skip((await filtr.count()) === 0, 'brak ogłoszeń z tematami');
  await expect(filtr.getByRole('link', { name: 'Wszystkie' })).toHaveAttribute('aria-current', 'page');

  const pierwszy = filtr.getByRole('link').nth(1);
  const nazwa = (await pierwszy.innerText()).replace(/\s*\d+$/, '').trim();
  await pierwszy.click();
  await expect(page).toHaveURL(/\/ogloszenia\/temat\/[a-z0-9-]+\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(nazwa);
  // każdy pokazany punkt ma ten temat (podświetlony)
  for (const punkt of await page.locator('li.punkt').all()) {
    await expect(punkt.locator('a.pigulka[aria-current]')).toHaveText(nazwa);
  }

  await page
    .getByRole('link', { name: /Całe ogłoszenia z/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/ogloszenia\/\d{4}-\d{2}-\d{2}\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Drukuj' })).toBeVisible();
});

test('intencje: tydzień lub informacja o braku; kontakt przy błędzie, ofiara za Mszę', async ({ page }) => {
  await page.goto('/intencje-mszalne/');
  await expect(page.getByRole('heading', { level: 1, name: 'Intencje mszalne' })).toBeVisible();
  const dni = page.locator('.dzien');
  if ((await dni.count()) === 0) {
    await expect(page.getByText('Intencje na ten tydzień nie zostały jeszcze opublikowane.')).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Zauważyłeś błąd w intencji?' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ofiara za Mszę świętą' })).toBeVisible();
});

test('Msze i nabożeństwa: porządek i sekcje z ustawień', async ({ page }) => {
  await page.goto('/nabozenstwa/');
  await expect(page.getByRole('heading', { name: 'Stały porządek Mszy' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sakramenty' })).toBeVisible();
});

for (const adres of [
  '/',
  '/ogloszenia/',
  '/intencje-mszalne/',
  '/nabozenstwa/',
  '/ogloszenia/temat/cmentarz/',
]) {
  test(`dostępność (axe, WCAG 2.2 AA): ${adres}`, async ({ page }) => {
    await page.goto(adres);
    const wynik = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const powazne = wynik.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(powazne.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}
