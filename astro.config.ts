// The site's build (README, Building the Site). Files in static/ are served
// as they are; everything else is built from src/ into dist/.
import sitemap from '@astrojs/sitemap';
import { defineConfig, envField, fontProviders } from 'astro/config';
import { pages, type PageMeta } from './src/data/pages';
import songbookRedirects from './src/integrations/songbook-redirects';

export default defineConfig({
  site: process.env.BASE_URL ?? 'https://www.ukuleletuesday.ie',
  publicDir: './static',
  outDir: './dist',
  // Every page URL ends in a slash (/book-us/), the form search results and
  // other sites link to; each page is built as book-us/index.html.
  trailingSlash: 'always',
  build: { format: 'directory' },
  // The build's switches (README, Configuration), read from astro:env/server.
  // A value Astro can't parse, such as ENABLE_ANALYTICS=1, fails the build
  // rather than silently counting as false: booleans are `true` or `false`.
  env: {
    schema: {
      // Mixpanel, on production builds only: CI sets it for deploys from main.
      ENABLE_ANALYTICS: envField.boolean({ context: 'client', access: 'public', default: false }),
      // The Events Calendar; false leaves it out, e.g. without Netlify Dev.
      ENABLE_CALENDAR: envField.boolean({ context: 'server', access: 'public', default: true }),
      // Where the songbook listing comes from: unset for the bucket, a JSON
      // snapshot's path, or `false` for none (src/lib/songbooks.ts).
      SONGBOOKS_SOURCE: envField.string({ context: 'server', access: 'public', optional: true }),
    },
  },
  image: {
    // Songbook covers are resized at build time from the songbooks bucket.
    domains: ['storage.googleapis.com'],
  },
  // Downloaded from Google Fonts at build time and served from our own origin,
  // with metric-matched fallbacks so the swap doesn't shift the page. The
  // weights are the ones site.css uses.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Poppins',
      cssVariable: '--font-poppins',
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Quicksand',
      cssVariable: '--font-quicksand',
      weights: [600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Pattaya',
      cssVariable: '--font-pattaya',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
  ],
  integrations: [
    songbookRedirects(),
    // /sitemap-index.xml and /sitemap-0.xml, which robots.txt advertises
    // (src/pages/robots.txt.ts). Every page is listed; its lastmod is the
    // `modified` date in src/data/pages.ts.
    sitemap({
      namespaces: { news: false, xhtml: false, image: false, video: false },
      serialize(item) {
        const meta = pages[new URL(item.url).pathname as keyof typeof pages] as PageMeta | undefined;
        return meta?.modified ? { ...item, lastmod: meta.modified } : item;
      },
    }),
  ],
});
