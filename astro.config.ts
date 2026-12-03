// The site's build (README, Building the Site). Files in static/ are served
// as they are; everything else is built from src/ into dist/.
import { defineConfig, fontProviders } from 'astro/config';
import songbookRedirects from './src/integrations/songbook-redirects';

export default defineConfig({
  site: process.env.BASE_URL ?? 'https://www.ukuleletuesday.ie',
  publicDir: './static',
  outDir: './dist',
  // Every page URL ends in a slash (/book-us/), the form search results and
  // other sites link to; each page is built as book-us/index.html.
  trailingSlash: 'always',
  build: { format: 'directory' },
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
  integrations: [songbookRedirects()],
});
