import type { APIRoute } from 'astro';

/** Advertises the sitemap (@astrojs/sitemap, astro.config.ts) on the build's own host. */
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nSitemap: ${new URL('sitemap-index.xml', site)}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
