// Keep each browser run on the checkout that started its static server.
export const port = Number(process.env.NAGHVA_TEST_PORT ?? 4322);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('NAGHVA_TEST_PORT must be a port number from 1 to 65535');
}
export const localOrigin = `http://127.0.0.1:${port}`;

/**
 * The release panel an Artist page fetches when a reader opens it, read from
 * the page's panels file. Without JavaScript the page cannot show panels, so
 * tests without it check that the route lands on the page that has the panel.
 */
export async function panelInFile(page: import('@playwright/test').Page, anchor: string) {
  const src = await page.locator('#release-panels').getAttribute('data-src');
  if (!src) return null;
  const html = await (await page.request.get(new URL(src, page.url()).href)).text();
  const section = html.match(new RegExp(`<section class="release-panel" id="${anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[\\s\\S]*?</section>`))?.[0];
  if (!section) return null;
  const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const text = (s: string) => decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  return {
    title: text(section.match(/<h3 class="release-title"[^>]*>([\s\S]*?)<\/h3>/)?.[1] ?? ''),
    text: text(section),
    meta: (section.match(/class="release-meta"/g) ?? []).length,
  };
}
