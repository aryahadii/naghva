import type { APIRoute } from 'astro';

// /releases/ holds Artist pages' release panels, which the pages fetch when a
// reader opens one. They are not pages of their own.
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /releases/\n\nSitemap: ${new URL('/sitemap-index.xml', site)}\n`);
