import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import record from './integrations/record';
import freshness, { lastmod } from './integrations/freshness';

// The address the site is published at: canonical links, hreflang, the
// sitemap and robots.txt all name it. Only a build on your own machine may
// leave SITE_URL out and use the local server; on CI, Cloudflare's included,
// a missing SITE_URL stops the build.
const site = process.env.SITE_URL ?? (process.env.CI ? undefined : 'http://localhost:4321');
if (!site) throw new Error('SITE_URL is not set. Set it to the address the site is published at, such as https://example.org.');

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [
    preact(),
    // Before the sitemap: it dates each page from what freshness found.
    freshness(),
    sitemap({
      // The root only sends visitors on to a language, and the 404 page is no page at all.
      // Release panels are fetched by Artist pages, not pages of their own.
      filter: (page) => {
        const path = decodeURI(new URL(page).pathname);
        return path !== '/' && !path.endsWith('/404/') && !path.endsWith('/search/') && !path.startsWith('/releases/');
      },
      i18n: { defaultLocale: 'en', locales: { en: 'en', fa: 'fa' } },
      serialize: (item) => {
        const date = lastmod.get(decodeURI(new URL(item.url).pathname));
        return date ? { ...item, lastmod: date } : item;
      },
    }),
    record(),
  ],
  vite: {
    // Logos come from ../assets/brand, outside the site's own folder.
    server: { fs: { allow: ['..'] } },
  },
});
