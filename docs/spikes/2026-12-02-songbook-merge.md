# Merging the songbooks microsite into `/songbook/`

Date: 2 December 2026. Related: [#180](https://github.com/UkuleleTuesday/website/issues/180), [#69](https://github.com/UkuleleTuesday/website/issues/69), [#165](https://github.com/UkuleleTuesday/website/issues/165), [#189](https://github.com/UkuleleTuesday/website/issues/189).

## Proposal

Make `www.ukuleletuesday.ie/songbook/` the songbook: the page lists the songbooks themselves, with covers, instead of linking to `songbooks.ukuleletuesday.ie`. Then retire the microsite as a page and redirect it to `/songbook/`.

The current `/songbook/` content (the slogan, the two paragraphs, the "Download songbooks" button and the Spotify embed) is dropped.

## Why

The [top-tasks review](2026-09-27-top-tasks-review.md) (F11) found the two songbook URLs competing in search, with the main-site page winning the brand query "ukulele tuesday songbook" (345 clicks a year at position 1) and then sending five in six songbook searchers on with a second click into another site. #180 recommended removing `/songbook/` and pointing everything at the microsite; this proposal goes the other way:

- `/songbook/` already holds the ranking for the brand query and 26% of the site's search clicks (855 a year, against 173 for the microsite). Keeping the URL keeps that signal; the microsite's smaller signal moves to it with a 301.
- The songbook gets the site's navigation, footer, analytics and design, which closes #69 (no way back from the microsite) by construction.
- One tap from the homepage and the menu, with nothing in between.

## What moves

| On the microsite | On `/songbook/` |
|---|---|
| Grid of covers, each opening the PDF | Kept. Two covers per row on a phone, in a white panel that overlaps the banner so they start on the first screen. |
| Featured, pinned and recently updated books first, the rest under "Show all songbooks (N more)" | Kept, same rules: the songbooks repo still decides the order. |
| "Updated" badge (last 7 days) and "Updated 3 days ago" | Kept. |
| Book subtitle (PDF subject) | Kept, clamped to three lines. |
| "What's new" changelog | Not ported: it is switched off on the microsite (`SHOW_CHANGELOG = False`). The feed can carry it once the upstream changelog is fixed. |
| "Support Ukulele Tuesday" box with €3 ask, amount raised and monthly supporters | Kept as "Free, and always will be", with the button going to `/support-us` like the rest of the site. |
| Floating Buy Me a Coffee widget | Dropped: third-party script, and the page already has the ask. |
| Copyright disclaimer, Buy Me a Coffee extras link, "Last updated" | Kept as small print. |
| `/<edition>/` links to each book's current PDF | Kept as `/songbook/<edition>/` (302 to the PDF). The microsite's own links keep working until phase 2 redirects them. |
| Mixpanel "Songbook Download" event | Kept, now in the main site's Mixpanel project (see Analytics). |

## How it works

The songbooks repo keeps doing what it does well: reading the bucket, applying `editions.yml` overrides, `visibility`, `pinned` and `featured_until`, and fetching Buy Me a Coffee stats, every 15 minutes. It now also writes its listing as data, `songbooks.json`, next to its `index.html`.

The website's `build.py` reads that feed and renders `templates/songbook/index.html` from it, so the page is static HTML: it works without JavaScript and is indexable. If the feed cannot be read, the build still succeeds and the page shows a single "Download the current songbook" button. The build also writes the `/songbook/<edition>/` redirects from the feed.

Rejected alternatives:

- **Read the bucket from the website build.** Duplicates the listing rules (and their tests) in two repos.
- **Render the list in the browser from the feed.** No list without JavaScript, nothing for search engines, and a slower first paint on a phone in the pub.
- **Proxy the microsite under `/songbook/`** (#180, option 2). One URL, but still two designs and the microsite's own navigation.

## Keeping it fresh

The website deploys only on a push to `main`, but songbooks change several times a week (the current book is rebuilt for each session, and `featured_until` flips at midnight). Without a trigger, `/songbook/` would lag until the next unrelated deploy. Two options:

1. **Recommended:** the songbooks workflow, after deploying, compares the new `songbooks.json` with the previous one and, if it changed, sends a `repository_dispatch` to this repo, whose CI then builds and deploys production. Needs a fine-grained token with access to this repo stored as a secret in the songbooks repo.
2. A scheduled production deploy here, every hour. No secret, but around 24 deploys a day, mostly unchanged.

Either way, add `repository_dispatch` (or `schedule`) to the deploy trigger of `.github/workflows/ci.yml`. Until then, the page is as fresh as the last deploy, which is why phase 2 waits for it.

## Phases

**Phase 1 (these pull requests).**
- songbooks: publish `songbooks.json`.
- website: render `/songbook/` from it, point the header, footer, homepage and Book Us links at `/songbook/`, add the edition redirects.
- Merge the songbooks change first: until its feed is live, this site's build falls back to the single button.

**Phase 2 (after the freshness trigger is in place).**
- Add `songbooks.ukuleletuesday.ie` to the Netlify site as a domain alias and move its DNS there. In `netlify.toml`, 301 `https://songbooks.ukuleletuesday.ie/` to `/songbook/` and `https://songbooks.ukuleletuesday.ie/:edition/*` to `/songbook/:edition/`, as is done for the apex host. GitHub Pages cannot send real 301s, so this is the only way to pass the search signal on cleanly.
- The songbooks repo keeps publishing the feed on its GitHub Pages URL (or to the bucket); point `DEFAULT_SONGBOOKS_FEED` there. It stops rendering `index.html`, the BMC widget and its Mixpanel snippet.
- Remove the `/songbook/:edition/` catch-all to the microsite, which would otherwise loop.
- Close #180 and #69; #165 is moot.

**Follow-ups.**
- Covers are hotlinked from the bucket as 1242 × 1755 PNGs of about 350 kB each, as on the microsite. Download them at build time and run them through `optimize-images.mjs` for AVIF/WebP at card widths, which would cut the phone page by roughly 1 MB.
- Add `ItemList`/`Book` structured data for the editions.
- Four to six weeks after phase 2, check in Search Console that "ukulele tuesday songbook" still lands on `/songbook/` and that combined songbook clicks did not fall.

## Analytics

The microsite reports to its own Mixpanel project; the main site to another, proxied and cookieless. After the move, "Songbook Download" (same name and properties, plus `songbook_edition`) is recorded in the main site's project, so the history before the move stays in the old one. Compare the two around the switch-over date before retiring the old project.

## Decisions for the team

1. Agree to keep `/songbook/` as the one songbook URL (reversing #180's recommendation).
2. Pick the freshness trigger: dispatch with a token (recommended) or an hourly deploy.
3. Agree to move `songbooks.ukuleletuesday.ie` DNS to Netlify for phase 2.
4. Confirm dropping the Spotify playlist and the floating Buy Me a Coffee widget.
