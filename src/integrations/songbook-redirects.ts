import { appendFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';
import { buildListing, editionSchema, readBucket, type Edition } from '../lib/songbooks';

/**
 * Appends a /songbook/<edition>/ rule per edition to dist/_redirects: a 302 to
 * that edition's current PDF, so every edition has a stable link (QR codes,
 * event pages). Anything else under /songbook/ (an edition published since the
 * build, or an old microsite path that songbooks.ukuleletuesday.ie now forwards
 * here) goes to the listing. The catch-all must not point back at the
 * microsite, which redirects here: the two would loop.
 */
export default function songbookRedirects(): AstroIntegration {
  return {
    name: 'songbook-redirects',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        // Integrations run outside Vite, where astro:env isn't available. The
        // content loader has already read the bucket, so this returns its result.
        const bucket = await readBucket(process.env.SONGBOOKS_SOURCE);
        const editions: Record<string, Edition> = {};
        for (const [name, raw] of Object.entries(bucket)) editions[name] = editionSchema.parse(raw);
        const redirects = buildListing(editions)?.redirects ?? new Map<string, string>();
        const lines = ['', '# Songbook editions, from the songbooks bucket (src/lib/songbooks.ts)'];
        for (const [name, url] of redirects) lines.push(`/songbook/${name}/ ${url} 302`);
        lines.push('/songbook/:edition/ /songbook/ 302', '/songbook/:edition/* /songbook/ 302');
        await appendFile(new URL('_redirects', dir), lines.join('\n') + '\n');
        logger.info(`Added ${redirects.size} songbook edition redirects to _redirects.`);
      },
    },
  };
}
