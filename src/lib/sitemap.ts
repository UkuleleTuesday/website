/**
 * The sitemaps (src/pages/sitemaps/), built from the page registry: one page
 * sitemap, and an index listing it. The index is served as sitemap.xml, which
 * robots.txt advertises, and as sitemap_index.xml, the address search engines
 * already have on file.
 */
import { pages, type PagePath } from '../data/pages';

/** Pages in the order of their source files: book-us/index.astro, …, index.astro, …. */
function sourceOrder(path: PagePath): string {
  return `${path.slice(1)}index.astro`;
}

function escape(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function xml(lines: string[]): Response {
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}

const entries = (Object.keys(pages) as PagePath[])
  .sort((a, b) => (sourceOrder(a) < sourceOrder(b) ? -1 : 1))
  .map((path) => ({ path, modified: (pages[path] as { modified?: string }).modified }));

export function pageSitemap(site: URL): Response {
  const base = site.href.replace(/\/$/, '');
  return xml([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.flatMap(({ path, modified }) => [
      '  <url>',
      `    <loc>${escape(base + path)}</loc>`,
      ...(modified ? [`    <lastmod>${escape(modified)}</lastmod>`] : []),
      '  </url>',
    ]),
    '</urlset>',
  ]);
}

export function sitemapIndex(site: URL): Response {
  const base = site.href.replace(/\/$/, '');
  const latest = entries
    .map((entry) => entry.modified)
    .filter((modified): modified is string => !!modified)
    .sort()
    .at(-1);
  return xml([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <sitemap>',
    `    <loc>${escape(`${base}/sitemaps/page-sitemap.xml`)}</loc>`,
    ...(latest ? [`    <lastmod>${escape(latest)}</lastmod>`] : []),
    '  </sitemap>',
    '</sitemapindex>',
  ]);
}
