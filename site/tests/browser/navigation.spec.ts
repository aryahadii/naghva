import { localOrigin } from './server';
import { expect, test } from '@playwright/test';

const artist = '/en/sanam-maroufkhani-a84/';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
});

test('release panels follow Back/Forward and close with Escape or the close link', async ({ page }) => {
  await page.goto(artist);
  const card = page.locator('[data-release]').first();
  const hash = await card.getAttribute('href');
  const dialog = page.locator('#release-dialog');
  await card.click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new URL(hash!, localOrigin + artist).href);
  await page.goBack();
  await expect(dialog).not.toBeVisible();
  await page.goForward();
  await expect(dialog).toBeVisible();
  // Reproduce a previous close event arriving after the panel has reopened.
  await dialog.dispatchEvent('close');
  await expect(page).toHaveURL(new URL(hash!, localOrigin + artist).href);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${artist}$`));
  await card.click();
  await expect(dialog).toBeVisible();
  await dialog.locator('[data-close]').click();
  await expect(dialog).not.toBeVisible();
});

test('a shared release link opens its panel and citations lead to an expanded source', async ({ page }) => {
  await page.goto(artist);
  const hash = await page.locator('[data-release]').first().getAttribute('href');
  await page.goto(artist + hash);
  const dialog = page.locator('#release-dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('.cite').first().click();
  const popover = page.locator('#cite-pop');
  await expect(popover).toBeVisible();
  const sourceLink = popover.locator('a').last();
  const source = await sourceLink.getAttribute('href');
  // A release's sources are part of its panel, so the source opens inside the dialog.
  await sourceLink.click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(artist + hash);
  await expect(dialog.locator(source!)).toBeInViewport();
  await expect(dialog.locator(source!).locator('xpath=ancestor::details')).toHaveAttribute('open', '');
});

test('Sahba’s tracks and programme segments link to their whole records in both languages', async ({ page }) => {
  const track = 'abouata-chaharmezrab-e-abouta-feat-pejman-hadadi-tse';
  const album = 'ancient-heritage-feat-pejman-hadadi-bfz';
  const segment = 'improvisation-in-mahur-freer-sackler-2017-s6v';
  for (const [lang, trackLabel, segmentLabel] of [
    ['en', 'Track of', 'Programme segment of'], ['fa', 'قطعه‌ای از', 'بخشی از برنامهٔ'],
  ]) {
    const path = `/${lang}/sahba-motallebi-yw4/`;
    await page.goto(`${path}#${track}`);
    const dialog = page.locator('#release-dialog');
    await expect(dialog.getByText(trackLabel, { exact: true })).toBeVisible();
    const albumLink = dialog.locator(`a[href="#${album}"], a[href="${path}#${album}"]`);
    await expect(albumLink).toHaveJSProperty('href', new URL(`${path}#${album}`, localOrigin).href);
    await albumLink.click();
    await expect(dialog.getByRole('heading', { name: 'Ancient Heritage (feat. Pejman Hadadi)' })).toBeVisible();
    const trackLink = dialog.locator(`a[href="#${track}"], a[href="${path}#${track}"]`);
    await expect(trackLink).toHaveJSProperty('href', new URL(`${path}#${track}`, localOrigin).href);
    await trackLink.click();
    await expect(dialog).toHaveAttribute('aria-labelledby', `dialog-${track}-title`);
    await expect(dialog.getByText(trackLabel, { exact: true })).toBeVisible();
    await page.goto(`${path}#${segment}`);
    await expect(dialog.getByText(segmentLabel, { exact: true })).toBeVisible();
    const programme = 'persian-music-classical-and-new-sjw';
    const programmeLink = dialog.locator(`a[href="#${programme}"], a[href="${path}#${programme}"]`);
    await expect(programmeLink).toBeVisible();
    await expect(programmeLink).toHaveJSProperty('href', new URL(`${path}#${programme}`, localOrigin).href);
    await programmeLink.click();
    await expect(dialog.getByRole('heading', { name: 'Persian Music: Classical and New', exact: true })).toBeVisible();
  }
});

test('an old filtered release timeline link still opens its reclassified track', async ({ page }) => {
  const fragment = 'entry-07b62589c0b63df7cba3';
  await page.goto(`/en/timeline/?artist=sahba-motallebi-yw4&kind=release#${fragment}`);
  const track = page.locator(`#${fragment}`);
  await expect(track).toHaveAttribute('data-kind', 'component');
  await expect(track).toBeVisible();
  await expect(track).toContainText('Chaharmezrab-e Abouta');
});

test('timeline year landings preserve the same entry across both calendars and filters', async ({ page }) => {
  await page.goto('/en/timeline/?artist=sanam-maroufkhani-a84&kind=release#2021');
  const first = page.locator('.year[id="2021"] .entry:not([hidden])').first();
  await expect(first).toBeInViewport();
  const id = await first.getAttribute('id');
  await page.locator('a.language').click();
  await expect(page).toHaveURL(new RegExp(`/fa/timeline/\\?artist=sanam-maroufkhani-a84&kind=release#${id}$`));
  await expect(page.locator(`#${id}`)).toBeInViewport();
  await page.locator('a.language').click();
  await expect(page).toHaveURL(new RegExp(`/en/timeline/\\?artist=sanam-maroufkhani-a84&kind=release#${id}$`));
  await expect(page.locator(`#${id}`)).toBeInViewport();
});

test('timeline scrolling selects the entry being read rather than the old year hash', async ({ page }) => {
  await page.goto('/en/timeline/#2024');
  const entry = page.locator('.entry').nth(30);
  const id = await entry.getAttribute('id');
  await entry.evaluate((element) => window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - 145, behavior: 'instant' }));
  await page.locator('a.language').click();
  await expect(page).toHaveURL(new RegExp(`/fa/timeline/#${id}$`));
  await expect(page.locator(`#${id}`)).toBeInViewport();
});

test('timeline with no visible entries switches language without an anchor', async ({ page }) => {
  await page.goto('/en/timeline/?artist=sanam-maroufkhani-a84&kind=#2024');
  await expect(page.locator('.timeline-empty')).toBeVisible();
  await page.locator('a.language').click();
  await expect(page).toHaveURL('/fa/timeline/?artist=sanam-maroufkhani-a84&kind=');
  await expect(page.locator('.timeline-empty')).toBeVisible();
});

test.describe('mobile search', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('a touch on a search result opens the artist', async ({ page }) => {
    await page.goto('/en/');
    await page.locator('astro-island:not([ssr])').first().waitFor();
    await page.getByRole('combobox').fill('sanam maroufkhani');
    const result = page.locator('.search-panel a').first();
    await expect(result).toBeVisible();
    await result.tap();
    await expect(page).toHaveURL(artist);
  });
});

test('every page header links to the code on GitHub, in both languages', async ({ page }) => {
  for (const path of ['/en/', '/fa/', artist, '/fa/timeline/']) {
    await page.goto(path);
    const link = page.locator('.site-header a.github');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', 'https://github.com/aryahadii/naghva');
    await expect(link).toHaveAccessibleName(path.startsWith('/fa/') ? 'نغوا در گیت‌هاب' : 'Naghva on GitHub');
  }
});

test('a release that cannot be fetched says so, and Close undoes the address', async ({ page }) => {
  await page.route('**/releases/**', (route) => route.abort());
  await page.goto(artist);
  const card = page.locator('[data-release]').first();
  await card.click();
  const dialog = page.locator('#release-dialog');
  await expect(dialog.locator('.release-notice')).toHaveText(/couldn't be loaded/);
  await dialog.locator('[data-close]').click();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(new URL(artist, localOrigin).href);
  await expect(card).toBeFocused();
  // The panels load once the connection is back.
  await page.unroute('**/releases/**');
  await card.click();
  await expect(dialog.locator('.release-title')).toBeVisible();
});

test('page sections and citations do not fetch the release panels', async ({ page }) => {
  const fetched: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/releases/')) fetched.push(request.url()); });
  await page.goto(`${artist}#life`);
  await page.goto(`${artist}#sources`);
  await page.evaluate(() => { location.hash = 'overview'; });
  await page.waitForTimeout(300);
  expect(fetched).toEqual([]);
});

test('a source opened from a release stays in the dialog and takes focus', async ({ page }) => {
  await page.goto(artist);
  await page.locator('[data-release]').first().click();
  const dialog = page.locator('#release-dialog');
  await dialog.locator('.cite').first().click();
  const link = page.locator('#cite-pop a').last();
  const target = await link.getAttribute('href');
  await link.click();
  await expect(dialog.locator(target!)).toBeFocused();
});
