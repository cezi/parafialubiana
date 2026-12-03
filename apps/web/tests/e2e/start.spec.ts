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
  await expect(page.getByRole('link', { name: '511 164 621' })).toHaveAttribute('href', 'tel:+48511164621');
  expect(bledy).toEqual([]);
});
