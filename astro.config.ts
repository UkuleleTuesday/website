// Astro spike (#336): Book Us and /songbook/ built with Astro, alongside the
// Jinja build. See docs/spikes/2026-12-03-astro.md.
//
// Astro's own public/ would collide with build.py's output folder, so the
// existing static/ is Astro's public folder too, and Astro builds into dist/.
import { defineConfig, fontProviders } from 'astro/config';
import songbookRedirects from './src/integrations/songbook-redirects';

export default defineConfig({
  site: process.env.BASE_URL ?? 'https://www.ukuleletuesday.ie',
  publicDir: './static',
  outDir: './dist',
  // The WordPress-era URLs: /book-us/, built as book-us/index.html.
  trailingSlash: 'always',
  build: { format: 'directory' },
  image: {
    // Songbook covers are resized at build time from the songbooks bucket.
    domains: ['storage.googleapis.com'],
    // The qualities optimize-images.mjs uses, so the comparison is like for like.
    service: { entrypoint: 'astro/assets/services/sharp', config: { avif: { quality: 60 }, webp: { quality: 85 } } },
  },
  // Self-hosted with metric-matched fallbacks, instead of the two-step Google
  // Fonts load. The weights are the ones site.css uses.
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
