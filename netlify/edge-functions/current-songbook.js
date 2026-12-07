const CURRENT_BUCKET = 'https://storage.googleapis.com/ukulele-tuesday-songbooks/current/';

// Run before the generated _redirects rule. If the manifest can't be read,
// let Netlify serve the build-time PDF (or the microsite if there was no snapshot).
export function currentSongbookRedirect(fetchManifest = fetch) {
  return async (request) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return;

    try {
      const manifest = await fetchManifest(new URL('latest.json', CURRENT_BUCKET), {
        signal: AbortSignal.timeout(2000),
        redirect: 'error',
      });
      if (!manifest.ok) return;

      const { pdf_filename: filename } = await manifest.json();
      // This is a filename, never a path or a URL supplied by the manifest.
      if (typeof filename !== 'string' || !/^[a-z0-9][a-z0-9._-]*\.pdf$/i.test(filename)) return;

      return new Response(null, {
        status: 302,
        headers: {
          Location: new URL(filename, CURRENT_BUCKET).href,
          'Cache-Control': 'no-store',
        },
      });
    } catch {
      return;
    }
  };
}

export default currentSongbookRedirect();
