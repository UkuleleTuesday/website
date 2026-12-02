"""The songbook listing on /songbook/, read from the songbooks bucket.

The songbook-generator (UkuleleTuesday/songbook-generator) publishes every
edition to a public Google Cloud Storage bucket, one folder per edition:

- latest.json names the current PDF and cover and carries the edition's
  title, subject and publish metadata: visibility ('public' or 'unlisted'),
  pinned and featured_until, set in the edition's generator config;
- changes.json lists the songs added and removed by each publish, newest
  first.

This module reads both at build time and decides what /songbook/ lists and in
what order. The bucket is publicly readable and listable, so no credentials
are needed. These rules come from the songbooks microsite
(UkuleleTuesday/songbooks), which this page replaces.
"""

import datetime
import json
import os
import re
import shutil
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo

BUCKET = 'ukulele-tuesday-songbooks'
BUCKET_URL = f'https://storage.googleapis.com/{BUCKET}'
LIST_URL = f'https://storage.googleapis.com/storage/v1/b/{BUCKET}/o'

# Overrides of an edition's publish metadata, for editions with no generator
# config (whose latest.json predates the visibility field) or to pull a book
# off the page without waiting for a generator publish. Normally empty: set
# visibility, pinned and featured_until in the generator instead.
OVERRIDES = {
    # Not managed by the generator: regenerating it would overwrite the joke PDF.
    'april-fools-2026': {'visibility': 'public'},
}

# Public editions whose songs changed in this window are listed first; older
# ones go under "Show all songbooks". Pinned and featured editions always come
# first.
FEATURED_WINDOW_DAYS = 30
# Editions whose songs changed in this window show their date line in green.
RECENT_DAYS = 7
# featured_until is a day in the sessions' timezone.
SITE_TZ = ZoneInfo('Europe/Dublin')
VISIBILITIES = ('public', 'unlisted')
TIMEOUT_SECONDS = 15

# Covers are shown 96 px wide, 128 px for the current songbook when it leads;
# these are those widths at 1x and 2x (download_covers).
COVER_WIDTHS = [96, 128, 192, 256]
COVERS_SOURCE_DIR = os.path.join('.cache', 'songbook-covers')
COVERS_PATH = 'assets/songbook-covers'


def _get_json(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'ukuleletuesday-website-build'})
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        return json.load(response)


def _get_json_or_none(url):
    try:
        return _get_json(url)
    except (OSError, ValueError):
        return None


def list_editions():
    """The bucket's top-level folders, one per edition."""
    names, page_token = set(), None
    while True:
        query = {'delimiter': '/', 'fields': 'prefixes,nextPageToken'}
        if page_token:
            query['pageToken'] = page_token
        data = _get_json(f'{LIST_URL}?{urllib.parse.urlencode(query)}')
        names.update(prefix.rstrip('/') for prefix in data.get('prefixes', []))
        page_token = data.get('nextPageToken')
        if not page_token:
            return sorted(names)


def fetch_bucket():
    """Reads every edition's latest.json and changes.json from the bucket.

    Returns {edition: {'latest': {...}, 'changes': {...} or None}}, skipping
    folders without a usable latest.json. Raises OSError when the bucket
    cannot be listed.
    """
    names = list_editions()

    def fetch(name):
        return name, {
            'latest': _get_json_or_none(f'{BUCKET_URL}/{name}/latest.json'),
            'changes': _get_json_or_none(f'{BUCKET_URL}/{name}/changes.json'),
        }

    with ThreadPoolExecutor(max_workers=8) as pool:
        editions = dict(pool.map(fetch, names))
    return {name: data for name, data in editions.items()
            if data['latest'] and data['latest'].get('pdf_filename')}


def parse_timestamp(value):
    """An ISO 8601 timestamp as an aware UTC datetime, or None."""
    if not value:
        return None
    try:
        dt = datetime.datetime.fromisoformat(value.replace('Z', '+00:00'))
    except (ValueError, TypeError, AttributeError):
        return None
    return dt.astimezone(datetime.timezone.utc) if dt.tzinfo else dt.replace(tzinfo=datetime.timezone.utc)


def parse_date(value):
    """featured_until as a date, or None."""
    if isinstance(value, datetime.date) and not isinstance(value, datetime.datetime):
        return value
    try:
        return datetime.date.fromisoformat(value)
    except (ValueError, TypeError):
        return None


def short_date(dt):
    """'29 Nov 2026', or '' without a date."""
    return f'{dt.day} {dt:%b %Y}' if dt else ''


def content_updated_at(latest, changes):
    """When the edition's songs last changed.

    The evergreen books are regenerated on a schedule even when nothing
    changed, so generated_at alone would make them look new every week. The
    newest changes.json entry that added or removed songs is the real signal;
    generated_at is the fallback for editions without one.
    """
    for entry in (changes or {}).get('entries', []):
        if entry.get('added') or entry.get('removed'):
            dt = parse_timestamp(entry.get('generated_at'))
            if dt:
                return dt
    return parse_timestamp(latest.get('generated_at'))


def edition_card(name, latest, changes, now):
    """One edition, shaped for the page."""
    override = OVERRIDES.get(name, {})
    visibility = override.get('visibility', latest.get('visibility'))
    updated = content_updated_at(latest, changes)
    cover = latest.get('cover_filename')
    return {
        'edition': name,
        'title': (latest.get('title') or name).replace('Ukulele Tuesday - ', ''),
        'subject': (latest.get('subject') or '').strip(),
        'pdf_url': f"{BUCKET_URL}/{name}/{latest['pdf_filename']}",
        'pdf_filename': latest['pdf_filename'],
        # Every edition published since mid-2026 has a cover; older ones show a placeholder.
        'cover_url': f'{BUCKET_URL}/{name}/{cover}' if cover else '',
        'cover_filename': cover or '',
        # A latest.json from before the visibility field is treated as unlisted.
        'visibility': visibility if visibility in VISIBILITIES else 'unlisted',
        'pinned': bool(override.get('pinned', latest.get('pinned', False))),
        'featured_until': parse_date(override.get('featured_until', latest.get('featured_until'))),
        'updated_dt': updated,
        'updated_at': updated.isoformat() if updated else None,
        'updated_display': short_date(updated),
        'recently_updated': bool(updated and now - updated <= datetime.timedelta(days=RECENT_DAYS)),
    }


def sort_key(card, today):
    """Featured (soonest-ending first), then pinned (by name), then the most
    recently updated."""
    if card['featured_until'] and today <= card['featured_until']:
        return (0, card['featured_until'].toordinal(), card['edition'])
    if card['pinned']:
        return (1, 0, card['edition'])
    dt = card['updated_dt']
    return (2, -dt.timestamp() if dt else float('inf'), card['edition'])


def build_listing(bucket, now=None):
    """The page's listing from fetch_bucket()'s data.

    Returns {'featured', 'more', 'redirects'}:
    the public editions split into the two sections, and every edition,
    unlisted ones included, mapped to its current PDF for the
    /songbook/<edition>/ redirects. Returns None when nothing is public.
    """
    now = now or datetime.datetime.now(datetime.timezone.utc)
    today = now.astimezone(SITE_TZ).date()
    cutoff = now - datetime.timedelta(days=FEATURED_WINDOW_DAYS)
    cards = [edition_card(name, data['latest'], data.get('changes'), now) for name, data in bucket.items()]
    public = sorted((c for c in cards if c['visibility'] == 'public'), key=lambda c: sort_key(c, today))
    if not public:
        return None
    featured = [c for c in public if sort_key(c, today)[0] < 2 or (c['updated_dt'] and c['updated_dt'] >= cutoff)]
    more = [c for c in public if c not in featured]
    return {
        'featured': featured,
        'more': more,
        'redirects': {c['edition']: c['pdf_url'] for c in sorted(cards, key=lambda c: c['edition'])},
    }


def load_songbooks(source=None):
    """The listing for /songbook/, or None to show the fallback link.

    `source` is SONGBOOKS_SOURCE: unset reads the bucket; a path reads a
    snapshot of fetch_bucket()'s output (the tests use
    tests/fixtures/songbook-bucket.json); 'false' skips the songbooks. An
    unreachable bucket is logged and gives None, so it never blocks a deploy.
    """
    if source == 'false':
        return None
    try:
        if source:
            with open(source, encoding='utf-8') as f:
                bucket = json.load(f)
        else:
            bucket = fetch_bucket()
    except (OSError, ValueError) as e:
        print(f"WARNING: could not read the songbooks from {source or BUCKET_URL}: {e}")
        return None
    return build_listing(bucket)


def _download(url, path):
    request = urllib.request.Request(url, headers={'User-Agent': 'ukuleletuesday-website-build'})
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        data = response.read()
    with open(path, 'wb') as f:
        f.write(data)


def download_covers(listing, source_dir=COVERS_SOURCE_DIR):
    """Downloads the listed editions' covers for optimize-songbook-covers.mjs.

    The bucket's covers are 1242 x 1755 PNGs of about 350 kB, shown 96 or 128
    px wide (#289). Each listed cover is saved to source_dir, and
    source_dir/covers.json tells optimize-songbook-covers.mjs which to resize
    to COVER_WIDTHS, as AVIF and WebP, into public/COVERS_PATH/<edition>/.
    Each card that got its cover gains 'cover_srcset' (by format) and
    'cover_src' for the template; a cover that fails to download stays
    hotlinked from the bucket. Returns the number of covers downloaded.
    """
    os.makedirs(source_dir, exist_ok=True)
    if not listing:
        # Nothing to resize: drop a manifest left by an earlier build.
        shutil.rmtree(source_dir)
        return 0
    cards = [c for c in listing['featured'] + listing['more']
             if c['cover_filename'] and re.fullmatch(r'[A-Za-z0-9_-]+', c['edition'])
             and re.fullmatch(r'[A-Za-z0-9._-]+\.(png|jpe?g|webp)', c['cover_filename'], re.IGNORECASE)]

    def fetch(card):
        path = os.path.join(source_dir, f"{card['edition']}--{card['cover_filename']}")
        try:
            _download(card['cover_url'], path)
        except OSError as e:
            print(f"WARNING: could not download the {card['edition']} cover, hotlinking it: {e}")
            return None
        return path

    with ThreadPoolExecutor(max_workers=8) as pool:
        paths = list(pool.map(fetch, cards))

    covers = []
    for card, path in zip(cards, paths):
        if not path:
            continue
        name = f"{card['edition']}/{os.path.splitext(card['cover_filename'])[0]}"
        url = f'/{COVERS_PATH}/{name}'
        card['cover_srcset'] = {
            fmt: ', '.join(f'{url}-{w}w.{fmt} {w}w' for w in COVER_WIDTHS) for fmt in ('avif', 'webp')
        }
        card['cover_src'] = f'{url}-{COVER_WIDTHS[0]}w.webp'
        covers.append({'source': path, 'name': name})

    # Drop covers left from earlier builds, so they aren't resized again.
    keep = {os.path.basename(c['source']) for c in covers} | {'covers.json'}
    for leftover in set(os.listdir(source_dir)) - keep:
        os.remove(os.path.join(source_dir, leftover))
    with open(os.path.join(source_dir, 'covers.json'), 'w', encoding='utf-8') as f:
        json.dump({'output_dir': os.path.join('public', COVERS_PATH), 'widths': COVER_WIDTHS,
                   'covers': covers}, f, indent=2)
    return len(covers)


def write_redirects(listing, output_dir):
    """Appends the songbook edition rules to output_dir/_redirects.

    Each edition gets /songbook/<edition>/, a 302 to its current PDF, so it
    has a stable link here (QR codes, event pages). Any other edition, or every
    edition when the bucket was unreachable, falls through to the songbooks
    microsite's own /<edition>/ page. Netlify applies the first matching rule.
    """
    redirects = (listing or {}).get('redirects') or {}
    safe = {name: url for name, url in redirects.items()
            if re.fullmatch(r'[A-Za-z0-9_-]+', name) and not re.search(r'\s', url)}
    lines = ['', '# Songbook editions, from the songbooks bucket (songbooks.py)']
    lines += [f'/songbook/{name}/ {url} 302' for name, url in sorted(safe.items())]
    lines.append('/songbook/:edition/ https://songbooks.ukuleletuesday.ie/:edition/ 302')
    with open(os.path.join(output_dir, '_redirects'), 'a', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    return len(safe)
