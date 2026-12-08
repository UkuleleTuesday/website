import { test, expect } from '@playwright/test';
import { currentSongbookRedirect } from '../netlify/edge-functions/current-songbook.js';

test('the current download follows a new manifest without a rebuild', async () => {
  const request = new Request('https://www.ukuleletuesday.ie/songbook/current/');
  const bucket = 'https://storage.googleapis.com/ukulele-tuesday-songbooks/current/';
  let filename = 'current-2026-12-06.pdf';
  const handler = currentSongbookRedirect(async (url: URL) => {
    expect(url.href).toBe(bucket + 'latest.json');
    return Response.json({ pdf_filename: filename });
  });

  const first = await handler(request);
  expect(first?.status).toBe(302);
  expect(first?.headers.get('location')).toBe(bucket + filename);
  expect(first?.headers.get('cache-control')).toBe('no-store');

  filename = 'current-2026-12-08.pdf';
  expect((await handler(request))?.headers.get('location')).toBe(bucket + filename);
});

test('the current download falls through to the generated redirect if the manifest fails', async () => {
  const request = new Request('https://www.ukuleletuesday.ie/songbook/current/');
  for (const fetchManifest of [
    async () => new Response(null, { status: 503 }),
    async () => Response.json({ pdf_filename: '../other.pdf' }),
    async () => new Response('not json'),
    async () => { throw new Error('bucket unavailable'); },
  ]) {
    expect(await currentSongbookRedirect(fetchManifest)(request)).toBeUndefined();
  }
});
