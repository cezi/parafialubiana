import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { wszystkieAdresy } from '../../src/lib/nawigacja';

test.describe('telefon', () => {
  test.skip(({ isMobile }) => !isMobile, 'tylko widok telefonu');

  test('„Zadzwoń” i „Napisz” na pierwszym ekranie każdej strony (ankieta)', async ({ page }) => {
    for (const adres of ['/', '/terminarz/', '/cmentarz/']) {
      await page.goto(adres);
      const wysokosc = page.viewportSize()!.height;
      for (const [nazwa, href] of [
        [/Zadzwoń/, 'tel:+48511164621'],
        [/Napisz/, 'mailto:plubiana@diecezja-pelplin.pl'],
      ] as const) {
        const link = page.getByRole('banner').getByRole('link', { name: nazwa });
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', href);
        const box = (await link.boundingBox())!;
        expect(box.y + box.height, `${adres}: ${nazwa} poniżej pierwszego ekranu`).toBeLessThan(wysokosc);
      }
    }
  });

  test('dolny pasek: 5 zakładek, bieżąca oznaczona; menu komputerowe ukryte', async ({ page }) => {
    await page.goto('/cmentarz/');
    const zakladki = page.getByRole('navigation', { name: 'Zakładki' });
    await expect(zakladki).toBeVisible();
    await expect(zakladki.getByRole('link')).toHaveCount(5);
    await expect(zakladki.getByRole('link', { name: 'Parafia' })).toHaveAttribute('aria-current', 'true');
    await expect(page.getByRole('navigation', { name: 'Menu główne' })).toBeHidden();
  });

  test('treść nie chowa się pod dolnym paskiem', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const pasek = (await page.getByRole('navigation', { name: 'Zakładki' }).boundingBox())!;
    const stopka = (await page.getByText(/^© \d{4}/).boundingBox())!;
    expect(stopka.y + stopka.height).toBeLessThanOrEqual(pasek.y);
  });
});

test.describe('komputer', () => {
  test.skip(({ isMobile }) => !!isMobile, 'tylko widok komputera');

  test('menu główne, przycisk „Ochrona dzieci”, bez paska zakładek', async ({ page }) => {
    await page.goto('/kancelaria-parafialna/');
    const menu = page.getByRole('navigation', { name: 'Menu główne' });
    await expect(menu.getByRole('link')).toHaveCount(7);
    await expect(menu.locator('[aria-current]')).toHaveCount(1);
    await expect(menu.getByRole('link', { name: 'Kancelaria i kontakt' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Ochrona dzieci i młodzieży' }),
    ).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Zakładki' })).toBeHidden();
  });
});

test('wszystkie adresy z nawigacji działają (200)', async ({ request }) => {
  for (const adres of wszystkieAdresy()) {
    const odp = await request.get(adres);
    expect(odp.status(), adres).toBe(200);
  }
});

test('„Przejdź do treści” — pierwszy element klawiatury, przenosi fokus do treści', async ({
  page,
  isMobile,
}) => {
  test.skip(!!isMobile, 'klawiatura — widok komputera');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const link = page.getByRole('link', { name: 'Przejdź do treści' });
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#tresc')).toBeFocused();
});

for (const adres of ['/', '/parafia/', '/nie-ma-takiej-strony/']) {
  test(`dostępność (axe, WCAG 2.2 AA): ${adres}`, async ({ page }) => {
    await page.goto(adres);
    const wynik = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const powazne = wynik.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(powazne.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}
