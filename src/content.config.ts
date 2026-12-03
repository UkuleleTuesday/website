import { defineCollection } from 'astro:content';
import type { Loader } from 'astro/loaders';
import { SONGBOOKS_SOURCE } from 'astro:env/server';
import { editionSchema, readBucket } from './lib/songbooks';

/**
 * The songbook editions, one entry per bucket folder (src/lib/songbooks.ts).
 * The schema validates each record, so a malformed latest.json fails the
 * build with the edition and the field in the message.
 */
const songbookLoader: Loader = {
  name: 'songbook-bucket',
  async load({ store, parseData, logger }) {
    const bucket = await readBucket(SONGBOOKS_SOURCE);
    store.clear();
    for (const [id, raw] of Object.entries(bucket)) {
      store.set({ id, data: await parseData({ id, data: raw as Record<string, unknown> }) });
    }
    logger.info(`${store.keys().length} songbook editions`);
  },
};

export const collections = {
  songbooks: defineCollection({ loader: songbookLoader, schema: editionSchema }),
};
