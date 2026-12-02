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
| Featured, pinned and recently updated books first, the rest under "Show all songbooks (N more)" | Kept, same rules, now in `songbooks.py`. On today's bucket the order, dates, badges and covers match the microsite exactly. |
| "Updated" badge (last 7 days) and "Updated 3 days ago" | Kept as the date line, in green for the last 7 days, rather than a badge over the cover. |
| Book subtitle (PDF subject) | Kept, clamped to three lines. |
| "What's new" changelog | Not ported: it is switched off on the microsite (`SHOW_CHANGELOG = False`). `changes.json` is already read, so it can be added once the upstream changelog is fixed. |
| "Support Ukulele Tuesday" box with €3 ask | Kept as "Free, and always will be", in the maroon band that ends the page as on the homepage, with the button going to `/support-us` like the rest of the site. |
| Amount raised and monthly supporters' names | Not ported: they come from the Buy Me a Coffee API, which needs a token and a cache against its rate limit. Can follow if wanted (see Decisions). |
| Floating Buy Me a Coffee widget | Dropped: third-party script, and the page already has the ask. |
| Copyright disclaimer, Buy Me a Coffee extras link | Kept as small print. |
| "Last updated" date | Dropped: each card already says when it was updated. |
| `editions.yml` overrides | `OVERRIDES` in `songbooks.py`: only April Fools 2026, which the generator doesn't manage. |
| `/<edition>/` links to each book's current PDF | Kept as `/songbook/<edition>/` (302 to the PDF). The microsite's own links keep working until phase 2 redirects them. |
| No way to link to a book on the listing | `/songbook/#<edition>` scrolls to the book (opening "Show all" if needed), and each card's Share link hands it out. |
| Mixpanel "Songbook Download" event | Kept, now in the main site's Mixpanel project (see Analytics). |

## How it works

The songbook-generator already publishes everything the page needs to a public bucket: per edition, `latest.json` (PDF, cover, title, subject, `visibility`, `pinned`, `featured_until`) and `changes.json` (songs added and removed). The microsite only lists the bucket, applies one override and sorts.

So the website's build reads the bucket directly (`songbooks.py`, standard library only, about 3 seconds for 13 editions) and renders `templates/songbook/index.html` as static HTML: it works without JavaScript and is indexable. The ordering rules move here from the songbooks repo. If the bucket can't be reached, the build still succeeds and the page shows a single "Download the current songbook" button. The build also writes the `/songbook/<edition>/` redirects.

Rejected alternatives:

- **Have the songbooks repo publish its listing as JSON for this site to render.** Keeps the rules where they are, but adds a hop between the generator and the page, and a repo to keep running for it.
- **Render the list in the browser.** No list without JavaScript, nothing for search engines, and a slower first paint on a phone in the pub.
- **Proxy the microsite under `/songbook/`** (#180, option 2). One URL, but still two designs and the microsite's own navigation.

## Keeping it fresh

The website deploys only on a push to `main`, but songbooks change several times a week (the current book is rebuilt for each session, and `featured_until` flips at midnight). Without a trigger, `/songbook/` would lag until the next unrelated deploy. Options:

1. **Recommended:** the songbook-generator, after publishing an edition, sends a `repository_dispatch` to this repo, whose CI then builds and deploys production; plus a nightly scheduled deploy just after midnight Dublin time for `featured_until` and the 7- and 30-day windows. Needs a fine-grained token with access to this repo as a secret in the generator repo.
2. A scheduled production deploy here every hour. No secret, around 24 deploys a day, mostly unchanged, and up to an hour's lag.

Either way, add the trigger to the deploy condition in `.github/workflows/ci.yml`. Until then the page is as fresh as the last deploy, which is why phase 2 waits for it.

## Phases

**Phase 1 (this pull request).** Render `/songbook/` from the bucket, point the header, footer, homepage and Book Us links at it, add the edition redirects. The microsite keeps running unchanged.

**Phase 2 (after the freshness trigger is in place).**
- Add `songbooks.ukuleletuesday.ie` to the Netlify site as a domain alias and move its DNS there. In `netlify.toml`, 301 `https://songbooks.ukuleletuesday.ie/` to `/songbook/` and `https://songbooks.ukuleletuesday.ie/:edition/*` to `/songbook/:edition/`, as is done for the apex host. GitHub Pages cannot send real 301s, so this is the only way to pass the search signal on cleanly.
- Remove the `/songbook/:edition/` catch-all to the microsite, and point the fallback button at `/songbook/current/`.
- Archive the songbooks repo.
- Close #180 and #69; #165 is moot.

**Follow-ups.**
- Covers are hotlinked from the bucket as 1242 × 1755 PNGs of about 350 kB each, as on the microsite. Download them at build time and run them through `optimize-images.mjs` for AVIF/WebP at card widths, which would cut the phone page by roughly 1 MB. Alternatively, have the generator publish a smaller cover.
- A page per edition at `/songbook/<edition>/`, with the PDF moving to `/songbook/<edition>/pdf`: cover, description, a download button with the file size and page count, and the song list from the generator's `manifest.json`. Shared links would preview with the cover, song titles would become searchable, and "is my song in the songbook?" would get an answer. The anchors above are the cheap first step.
- Add `ItemList`/`Book` structured data for the editions.
- Four to six weeks after phase 2, check in Search Console that "ukulele tuesday songbook" still lands on `/songbook/` and that combined songbook clicks did not fall.

## Analytics

The microsite reports to its own Mixpanel project; the main site to another, proxied and cookieless. After the move, "Songbook Download" (same name and properties, plus `songbook_edition`) is recorded in the main site's project, so the history before the move stays in the old one. Compare the two around the switch-over date before retiring the old project.

## Decisions for the team

1. Agree to keep `/songbook/` as the one songbook URL (reversing #180's recommendation).
2. Pick the freshness trigger: a dispatch from the generator plus a nightly deploy (recommended), or an hourly deploy.
3. Agree to move `songbooks.ukuleletuesday.ie` DNS to Netlify for phase 2.
4. Confirm dropping the Spotify playlist, the floating Buy Me a Coffee widget, and the amount raised and monthly supporters' names (or bring the last two back with a Buy Me a Coffee token in this repo's CI).
