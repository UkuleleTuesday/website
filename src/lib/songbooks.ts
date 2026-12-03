/**
 * The songbook listing on /songbook/, read from the songbooks bucket: the
 * TypeScript port of songbooks.py (#336 spike).
 *
 * The songbook-generator publishes every edition to a public Google Cloud
 * Storage bucket, one folder per edition: latest.json names the current PDF
 * and cover and carries the publish settings (visibility, pinned,
 * featured_until); changes.json lists the songs each publish added or
 * removed. Both are validated against the schemas below, so a malformed
 * record fails the build and names the edition and the field.
 */
import { readFile } from 'node:fs/promises';
import { z } from 'astro/zod';

export const BUCKET = 'ukulele-tuesday-songbooks';
export const BUCKET_URL = `https://storage.googleapis.com/${BUCKET}`;
const LIST_URL = `https://storage.googleapis.com/storage/v1/b/${BUCKET}/o`;

/** Overrides for editions the generator doesn't manage (see songbooks.py). */
const OVERRIDES: Record<string, Partial<Pick<Latest, 'visibility' | 'pinned' | 'featured_until'>>> = {
  // Not managed by the generator: regenerating it would overwrite the joke PDF.
  'april-fools-2026': { visibility: 'public' },
};

/** Public editions whose songs changed in this window are listed first. */
const FEATURED_WINDOW_DAYS = 30;
/** Editions whose songs changed in this window show their date line in green. */
const RECENT_DAYS = 7;
/** featured_until is a day in the sessions' timezone. */
const SITE_TZ = 'Europe/Dublin';
const DAY_MS = 24 * 60 * 60 * 1000;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected a YYYY-MM-DD date');

export const latestSchema = z.object({
  pdf_filename: z.string().min(1),
  cover_filename: z.string().regex(/^[A-Za-z0-9._-]+\.(png|jpe?g|webp)$/i).optional(),
  generated_at: z.string().optional(),
  title: z.string().optional(),
  subject: z.string().optional(),
  // A latest.json from before the visibility field is treated as unlisted.
  visibility: z.enum(['public', 'unlisted']).optional(),
  pinned: z.boolean().optional(),
  featured_until: isoDate.nullish(),
});

export const changesSchema = z.object({
  entries: z
    .array(
      z.object({
        generated_at: z.string().optional(),
        added: z.array(z.unknown()).optional(),
        removed: z.array(z.unknown()).optional(),
      }),
    )
    .default([]),
});

/** One bucket folder, as the content loader stores it. */
export const editionSchema = z.object({
  latest: latestSchema,
  changes: changesSchema.nullable(),
});

export type Latest = z.infer<typeof latestSchema>;
export type Edition = z.infer<typeof editionSchema>;

/** One edition, shaped for the page. */
export interface SongbookCard {
  edition: string;
  title: string;
  subject: string;
  pdfUrl: string;
  pdfFilename: string;
  /** The bucket's full-size cover, resized at build time by <Picture>. */
  coverUrl: string | null;
  visibility: 'public' | 'unlisted';
  pinned: boolean;
  featuredUntil: string | null;
  updated: Date | null;
  recentlyUpdated: boolean;
}

export interface SongbookListing {
  featured: SongbookCard[];
  more: SongbookCard[];
  /** Every edition, unlisted ones included, mapped to its current PDF. */
  redirects: Map<string, string>;
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'ukuleletuesday-website-build' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function getJsonOrNull(url: string): Promise<unknown> {
  try {
    return await getJson(url);
  } catch {
    return null;
  }
}

/** The bucket's top-level folders, one per edition. */
async function listEditions(): Promise<string[]> {
  const listPage = z.object({ prefixes: z.array(z.string()).default([]), nextPageToken: z.string().optional() });
  const names = new Set<string>();
  let pageToken: string | undefined;
  do {
    const query = new URLSearchParams({ delimiter: '/', fields: 'prefixes,nextPageToken' });
    if (pageToken) query.set('pageToken', pageToken);
    const page = listPage.parse(await getJson(`${LIST_URL}?${query}`));
    page.prefixes.forEach((prefix) => names.add(prefix.replace(/\/$/, '')));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return [...names].sort();
}

/**
 * Every edition's latest.json and changes.json, unvalidated: the loader
 * validates them. Folders without a latest.json naming a PDF are skipped, as
 * songbooks.py does.
 */
async function fetchBucket(): Promise<Record<string, { latest: unknown; changes: unknown }>> {
  const names = await listEditions();
  const editions = await Promise.all(
    names.map(async (name) => {
      const [latest, changes] = await Promise.all([
        getJsonOrNull(`${BUCKET_URL}/${name}/latest.json`),
        getJsonOrNull(`${BUCKET_URL}/${name}/changes.json`),
      ]);
      return [name, { latest, changes }] as const;
    }),
  );
  return Object.fromEntries(
    editions.filter(([, data]) => typeof data.latest === 'object' && data.latest && 'pdf_filename' in data.latest),
  );
}

/**
 * The bucket, or the snapshot named by SONGBOOKS_SOURCE (a JSON file in
 * fetchBucket()'s shape; tests/fixtures/songbook-bucket.json is one), or
 * nothing with SONGBOOKS_SOURCE=false. An unreachable bucket is logged and
 * gives nothing, so it never blocks a deploy: the page then links to the
 * current songbook.
 *
 * Read once per build: the content loader and the redirects integration
 * share the result.
 */
export function readBucket(source = process.env.SONGBOOKS_SOURCE): Promise<Record<string, unknown>> {
  const cache = globalThis as typeof globalThis & { __songbookBucket?: Promise<Record<string, unknown>> };
  cache.__songbookBucket ??= (async () => {
    if (source === 'false') return {};
    try {
      return source ? JSON.parse(await readFile(source, 'utf-8')) : await fetchBucket();
    } catch (error) {
      console.warn(`WARNING: could not read the songbooks from ${source || BUCKET_URL}: ${error}`);
      return {};
    }
  })();
  return cache.__songbookBucket;
}

function parseTimestamp(value: string | undefined): Date | null {
  if (!value) return null;
  // Timestamps without an offset are UTC, as in songbooks.py.
  const date = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * When the edition's songs last changed: the newest changes.json entry that
 * added or removed songs, or generated_at for editions without one. The
 * evergreen books are regenerated weekly even when nothing changed.
 */
function contentUpdatedAt({ latest, changes }: Edition): Date | null {
  for (const entry of changes?.entries ?? []) {
    if (entry.added?.length || entry.removed?.length) {
      const date = parseTimestamp(entry.generated_at);
      if (date) return date;
    }
  }
  return parseTimestamp(latest.generated_at);
}

export function toCard(name: string, data: Edition, now: Date): SongbookCard {
  const latest = { ...data.latest, ...OVERRIDES[name] };
  const updated = contentUpdatedAt(data);
  return {
    edition: name,
    title: (latest.title || name).replace('Ukulele Tuesday - ', ''),
    subject: (latest.subject ?? '').trim(),
    pdfUrl: `${BUCKET_URL}/${name}/${latest.pdf_filename}`,
    pdfFilename: latest.pdf_filename,
    coverUrl: latest.cover_filename ? `${BUCKET_URL}/${name}/${latest.cover_filename}` : null,
    visibility: latest.visibility ?? 'unlisted',
    pinned: latest.pinned ?? false,
    featuredUntil: latest.featured_until ?? null,
    updated,
    recentlyUpdated: !!updated && now.getTime() - updated.getTime() <= RECENT_DAYS * DAY_MS,
  };
}

/** Today in Dublin, as YYYY-MM-DD. */
function siteToday(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SITE_TZ }).format(now);
}

type SortKey = [group: 0 | 1 | 2, order: string | number, edition: string];

/** Featured (soonest-ending first), then pinned (by name), then the most recently updated. */
function sortKey(card: SongbookCard, today: string): SortKey {
  if (card.featuredUntil && today <= card.featuredUntil) return [0, card.featuredUntil, card.edition];
  if (card.pinned) return [1, 0, card.edition];
  return [2, card.updated ? -card.updated.getTime() : Infinity, card.edition];
}

function compareKeys(a: SortKey, b: SortKey): number {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i]! < b[i]! ? -1 : 1;
  }
  return 0;
}

/** The page's listing, or null when nothing is public. */
export function buildListing(editions: Record<string, Edition>, now = new Date()): SongbookListing | null {
  const today = siteToday(now);
  const cutoff = now.getTime() - FEATURED_WINDOW_DAYS * DAY_MS;
  const cards = Object.entries(editions).map(([name, data]) => toCard(name, data, now));
  const isFeatured = (card: SongbookCard) =>
    sortKey(card, today)[0] < 2 || (!!card.updated && card.updated.getTime() >= cutoff);
  const publicCards = cards
    .filter((card) => card.visibility === 'public')
    .sort((a, b) => compareKeys(sortKey(a, today), sortKey(b, today)));
  if (!publicCards.length) return null;
  return {
    featured: publicCards.filter(isFeatured),
    more: publicCards.filter((card) => !isFeatured(card)),
    redirects: new Map(
      cards
        .filter((card) => /^[A-Za-z0-9_-]+$/.test(card.edition) && !/\s/.test(card.pdfUrl))
        .sort((a, b) => (a.edition < b.edition ? -1 : 1))
        .map((card) => [card.edition, card.pdfUrl]),
    ),
  };
}

/** '29 Nov 2026', as songbooks.py writes it. */
export function shortDate(date: Date): string {
  const month = date.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' });
  return `${date.getUTCDate()} ${month} ${date.getUTCFullYear()}`;
}

/** Python's isoformat() for a UTC time, which the page's <time> elements carry. */
export function isoTimestamp(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, '+00:00');
}
