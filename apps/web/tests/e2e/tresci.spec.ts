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

test('terminarz: kalendarz miesiąca z dniem dzisiejszym, lista lub informacja, kolejny miesiąc', async ({
  page,
}) => {
  await page.goto('/terminarz/');
  await expect(page.getByRole('heading', { level: 1, name: 'Terminarz' })).toBeVisible();
  const kalendarz = page.getByRole('table');
  await expect(kalendarz.locator('caption')).toHaveText(/\d{4}/);
  await expect(kalendarz.locator('td[aria-current="date"]')).toHaveCount(1);
  const terminy = page.locator('li.termin');
  if ((await terminy.count()) === 0) {
    await expect(page.getByText('W najbliższym czasie nie ma zaplanowanych wydarzeń.')).toBeVisible();
  }
  await expect(page.getByRole('link', { name: /Pobierz cały terminarz/ })).toHaveAttribute(
    'href',
    '/terminarz/kalendarz.ics',
  );
  await page.getByRole('link', { name: 'Następny miesiąc' }).click();
  await expect(page).toHaveURL(/\/terminarz\/miesiac\/\d{4}-\d{2}\/$/);
  await expect(page.getByRole('link', { name: 'Poprzedni miesiąc' })).toBeVisible();
});

test('terminarz: szczegóły wydarzenia i plik kalendarza', async ({ page, request }) => {
  await page.goto('/terminarz/');
  const pierwsze = page.locator('li.termin a.wydarzenie__link').first();
  test.skip((await pierwsze.count()) === 0, 'brak nadchodzących wydarzeń');
  const tytul = (await pierwsze.innerText()).trim();
  await pierwsze.click();
  await expect(page).toHaveURL(/\/terminarz\/[a-z0-9-]+\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(tytul);
  await expect(page.getByText('Kiedy')).toBeVisible();

  const kalendarz = page.getByRole('link', { name: 'Dodaj do kalendarza' });
  if (await kalendarz.count()) {
    const odp = await request.get((await kalendarz.getAttribute('href'))!);
    expect(odp.headers()['content-type']).toContain('text/calendar');
    expect(await odp.text()).toContain('BEGIN:VEVENT');
  }
  const wynik = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    wynik.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id),
  ).toEqual([]);
});

test('terminarz: cały kalendarz .ics', async ({ request }) => {
  const odp = await request.get('/terminarz/kalendarz.ics');
  expect(odp.ok()).toBe(true);
  const tresc = await odp.text();
  expect(tresc.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  expect(tresc).toContain('X-WR-CALNAME:');
});

test('dział Parafia: wszystkie podstrony z opisami', async ({ page }) => {
  await page.goto('/parafia/');
  const linki = page.getByRole('main').getByRole('link');
  expect(await linki.count()).toBeGreaterThanOrEqual(8);
  await linki.filter({ hasText: 'Historia parafii' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Historia parafii' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Proboszczowie' })).toBeVisible();
});

test('kancelaria: godziny, kontakt, konto, klauzula RODO po rozwinięciu', async ({ page }) => {
  await page.goto('/kancelaria-parafialna/');
  await expect(page.getByRole('heading', { name: 'Godziny kancelarii' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Telefon komórkowy/ })).toHaveAttribute(
    'href',
    /^tel:\+48\d{9}$/,
  );
  await expect(page.getByRole('link', { name: 'Wyznacz trasę' })).toBeVisible();
  await page.getByText('Klauzula informacyjna (RODO)').click();
  await expect(page.getByText(/Kościelnego Inspektora Ochrony Danych/)).toBeVisible();
});

test('cmentarz: wyszukiwarka i regulamin, bez godzin otwarcia i opłat (parafia 25.11)', async ({ page }) => {
  await page.goto('/cmentarz/');
  await expect(page.getByRole('link', { name: /Wyszukiwarka grobów/ })).toHaveAttribute(
    'href',
    /^https:\/\//,
  );
  await expect(page.getByRole('heading', { name: 'Regulamin cmentarza parafialnego' })).toBeVisible();
  const tresc = await page.getByRole('main').innerText();
  expect(tresc).not.toMatch(/\d+\s*zł/);
  expect(tresc).not.toMatch(/do zmroku|22:00|2200/);
});

test('ochrona dzieci: telefony pomocowe, osoba zaufana, dokument PDF', async ({ page, request }) => {
  await page.goto('/ochrona-dzieci-i-mlodziezy/');
  await expect(page.getByRole('link', { name: /116 111/ })).toHaveAttribute('href', 'tel:116111');
  await expect(page.getByText(/Osoba zaufana/)).toBeVisible();
  await expect(page.getByRole('heading', { name: /zasady dla dzieci i młodzieży/ })).toBeVisible();
  for (const nazwa of [/Wytyczne/, /zasady dla dzieci i młodzieży \(do wydruku\)/]) {
    const pdf = page.getByRole('link', { name: nazwa }).last();
    const odp = await request.get((await pdf.getAttribute('href'))!);
    expect(odp.ok()).toBe(true);
    expect((await odp.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
});

test('nekrologi: strona działa z listą albo bez nekrologów', async ({ page }) => {
  await page.goto('/nekrologi/');
  await expect(page.getByRole('heading', { level: 1, name: 'Nekrologi' })).toBeVisible();
  const wpisy = page.locator('main article');
  if ((await wpisy.count()) === 0) await expect(page.getByText('Obecnie nie ma nekrologów.')).toBeVisible();
  else await expect(wpisy.first().getByText('Pogrzeb')).toBeVisible();
});

test('kronika: lista i wpis z linkiem „Zgłoś zdjęcie do usunięcia”', async ({ page }) => {
  await page.goto('/kronika/');
  await expect(page.getByRole('heading', { level: 1, name: 'Kronika parafii' })).toBeVisible();
  const wpisy = page.locator('main a[href^="/kronika/"]');
  if ((await wpisy.count()) === 0) {
    await expect(page.getByText('Pierwsze wpisy pojawią się wkrótce.')).toBeVisible();
    return;
  }
  await wpisy.first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const zdjecia = page.locator('main figure img');
  if ((await zdjecia.count()) > 0) {
    await expect(zdjecia.first()).toHaveAttribute('alt', /.+/);
    await expect(page.getByRole('link', { name: 'Zgłoś zdjęcie do usunięcia' })).toHaveAttribute(
      'href',
      /^mailto:/,
    );
    // Lightbox: kliknięcie miniatury otwiera powiększenie, Esc zamyka.
    await page.locator('main figure a').first().click();
    const lightbox = page.getByRole('dialog', { name: 'Powiększone zdjęcie' });
    await expect(lightbox).toBeVisible();
    await expect(lightbox.locator('img')).toHaveAttribute('src', /\/uploads\/.+\.webp$/);
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();
  }
});

test('biuletyn: numery, strona numeru do czytania, PDF do pobrania; karta na stronie głównej', async ({
  page,
  request,
}) => {
  await page.goto('/biuletyn/');
  await expect(page.getByRole('heading', { level: 1, name: 'Biuletyn „Lubianô”' })).toBeVisible();
  const czytaj = page.getByRole('link', { name: 'Czytaj numer' });
  if ((await czytaj.count()) === 0) {
    await expect(page.getByText('Pierwszy numer pojawi się wkrótce.')).toBeVisible();
    return;
  }
  // Numer czyta się na stronie (w aplikacji PWA otwarty PDF nie miał „wstecz”), PDF jest tylko do pobrania.
  await czytaj.click();
  await expect(page).toHaveURL(/\/biuletyn\/[^/]+\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Nr / })).toBeVisible();
  await expect(page.getByRole('link', { name: /Wszystkie numery/ }).first()).toBeVisible();
  const strony = page.getByRole('list', { name: 'Strony biuletynu' }).getByRole('img');
  expect(await strony.count()).toBeGreaterThan(0);
  await expect(strony.first()).toHaveAttribute('alt', 'Strona 1');
  const pdf = page.getByRole('link', { name: /Pobierz PDF/ });
  await expect(pdf).toHaveAttribute('download', /^Lubiano-.+\.pdf$/);
  const adres = await pdf.getAttribute('href');
  expect(adres).toMatch(/^\/uploads\/biuletyn\/.+\.pdf$/);
  const odp = await request.get(adres!);
  expect(odp.status()).toBe(200);
  expect(odp.headers()['content-type']).toContain('application/pdf');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Biuletyn „Lubianô”' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Czytaj numer/ })).toHaveAttribute(
    'href',
    /^\/biuletyn\/.+\/$/,
  );
});

test('biuletyn: w aplikacji na iPhonie „Pobierz PDF” otwiera okno udostępniania, nie PDF', async ({
  page,
}) => {
  // iOS w aplikacji z ekranu głównego ignoruje download/attachment — PDF otwierał się bez możliwości powrotu.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: async (dane: ShareData) => {
        const plik = dane.files?.[0];
        (window as unknown as { udostepnione: string }).udostepnione =
          `${plik?.name} ${plik?.type} ${plik?.size}`;
      },
    });
  });
  await page.goto('/biuletyn/2026-11-20-nr-2/');
  const adres = page.url();
  await page.getByRole('link', { name: /Pobierz PDF/ }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { udostepnione?: string }).udostepnione))
    .toMatch(/^Lubiano-nr-2\.pdf application\/pdf [1-9]\d+$/);
  expect(page.url()).toBe(adres);
});

test('duszpasterstwo: wyróżniona grupa i lista grup', async ({ page }) => {
  await page.goto('/duszpasterstwo/');
  await expect(page.getByRole('heading', { level: 1, name: 'Duszpasterstwo i grupy' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Grupy parafialne' })).toBeVisible();
});

for (const adres of [
  '/',
  '/terminarz/',
  '/parafia/',
  '/kancelaria-parafialna/',
  '/duszpasterstwo/',
  '/duszpasterze/',
  '/historia-parafii/',
  '/nekrologi/',
  '/kronika/',
  '/biuletyn/',
  '/biuletyn/2026-11-20-nr-2/',
  '/offline/',
  '/aplikacja/',
  '/cmentarz/',
  '/ochrona-dzieci-i-mlodziezy/',
  '/polityka-prywatnosci/',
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
