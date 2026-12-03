import { appendFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';
import { buildListing, editionSchema, readBucket, type Edition } from '../lib/songbooks';

/**
 * Appends a /songbook/<edition>/ rule per edition to dist/_redirects: a 302 to
 * that edition's current PDF, so every edition has a stable link (QR codes,
 * event pages). Other editions fall through to the songbooks microsite. The
 * port of songbooks.write_redirects().
 */
export default function songbookRedirects(): AstroIntegration {
  return {
    name: 'songbook-redirects',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const bucket = await readBucket();
        const editions: Record<string, Edition> = {};
        for (const [name, raw] of Object.entries(bucket)) editions[name] = editionSchema.parse(raw);
        const redirects = buildListing(editions)?.redirects ?? new Map<string, string>();
        const lines = ['', '# Songbook editions, from the songbooks bucket (src/lib/songbooks.ts)'];
        for (const [name, url] of redirects) lines.push(`/songbook/${name}/ ${url} 302`);
        lines.push('/songbook/:edition/ https://songbooks.ukuleletuesday.ie/:edition/ 302');
        await appendFile(new URL('_redirects', dir), lines.join('\n') + '\n');
        logger.info(`Added ${redirects.size} songbook edition redirects to _redirects.`);
      },
    },
  };
}
