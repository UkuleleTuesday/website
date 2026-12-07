# Ukulele Tuesday Website

This project contains the source code and build process for the [Ukulele Tuesday website](https://www.ukuleletuesday.ie/), published on Netlify.

## Purpose

Ukulele Tuesday runs a free weekly play-along session in Dublin and performs as a band at concerts and festivals. The site follows Gerry McGovern's [Top Tasks](https://gerrymcgovern.com/top-tasks/) method: it is built around the tasks visitors come to do, ranked by how often they come up and what each is worth to us. A year of Search Console data and our own experience of running the group put five at the top: come to a session, use the songbook, book us, support us, join the community. The evidence and reasoning are in the [top-tasks review](docs/spikes/2026-09-27-top-tasks-review.md).

Do:

- Give every page and menu item one of those tasks to serve; anything else (story, governance, press) goes on an About page ([what belongs there](https://www.nngroup.com/articles/about-us-information-on-websites/)) or into the footer.
- Weigh value as well as frequency: event organisers are a tiny share of visits and by far the most valuable, so their needs count more than their numbers.
- Make each top task reachable in one tap from the homepage, and answer the first-timer's questions (when, where, is it free, is it on this week) in its first screen, as facts rather than prose.
- Write titles, headings, menu labels and meta descriptions in the words people search for. How copy sounds beyond that is in DESIGN.md's [Voice & Content Strategy](DESIGN.md#voice--content-strategy).
- Put proof next to the decision it supports ([social proof](https://www.nngroup.com/videos/social-proof-ux/)), FAQs and policies likewise, and use the footer for what every page needs: the top tasks, contact, Code of Conduct and WhatsApp. Leave the session time and venue to the homepage and the Play-Along Session page, which take them from the calendar: the venue moves.
- Design for a phone in the pub first; organisers, on desktop, are the exception.
- Judge a change by whether more visitors complete their task, not by page views.

Don't:

- Add a page, section or menu item because the content exists.

How pages look and read (layout, components, colour, type and voice) is in [DESIGN.md](DESIGN.md).

## Overview

[Astro](https://astro.build/) builds every page to plain HTML at build time, from the TypeScript and `.astro` sources in `src/`, and Netlify serves the result. No page is rendered on request. The few features that need a server run on Netlify:

- **Contact form:** Netlify Forms receives the messages (`src/components/ContactForm.astro`).
- **Events calendar:** `netlify/functions/calendar.js` reads the upcoming events from Google Calendar, so the API key stays off the page (see [Events Calendar](#events-calendar)).
- **WhatsApp community:** `netlify/functions/whatsapp-gate.js` returns the invite link only once the visitor has agreed to the Code of Conduct.
- **Donations:** the `donate` edge function sends `/donate`, `/donate-qr` and `/support-us` to Buy Me a Coffee, tagged with where the visitor came from.

The songbooks on `/songbook/` are read at build time from the bucket the [songbook-generator](https://github.com/UkuleleTuesday/songbook-generator) publishes them to (see [Songbook page](#songbook-page)).

## Prerequisites

- Node 22.23.4 or later (Astro's minimum) and `pnpm`, to build and test the site.
- [uv](https://github.com/astral-sh/uv), only to run the pre-commit hooks with `uvx`.

## Usage

### Building the Site

The site is built with [Astro](https://docs.astro.build/) from `src/` into `dist/`:

```bash
pnpm install    # also installs the Playwright browsers
pnpm build      # builds the site into dist/
pnpm check      # type-checks the pages, components, TypeScript and browser scripts
pnpm dev        # dev server with hot reload on http://localhost:4321
```

- `src/pages/` holds one `.astro` file per page; its path is the page's URL (`src/pages/book-us/index.astro` is `/book-us/`). `src/pages/robots.txt.ts` writes `robots.txt`, pointing at the sitemap.
- `src/data/pages.ts` holds every page's title, description, sharing image and last-modified date. The layout reads it, and `pnpm check` fails for a page that isn't listed.
- The sitemap, `/sitemap-index.xml` and `/sitemap-0.xml`, is written by [`@astrojs/sitemap`](https://docs.astro.build/en/guides/integrations-guide/sitemap/) (`astro.config.ts`). It lists every page, with its `lastmod` from the `modified` date in `src/data/pages.ts`. `_redirects` sends the sitemaps' earlier `/sitemaps/…` addresses to the new ones.
- `src/data/credits.ts` lists the people whose photos or footage the site uses. The footer credits them on every page, under the copyright; add an entry when the site uses someone's work.
- `src/layouts/Base.astro` is the page shell; `src/components/` holds the shared parts (header, footer, banner, offer rows, contact form…).
- `src/styles/` holds `site.css` and the generated `tokens.css`; `src/scripts/` the browser scripts, in TypeScript (`globals.d.ts` declares the globals they use, such as `window.mixpanel`). Astro bundles and minifies both, with a content hash in each file name.
- `src/assets/images/` holds the photos the pages show. Astro resizes them into AVIF, WebP and JPEG at build time; see [Images](#images).
- Files in `static/` are copied to `dist/` as they are: `_redirects`, the Code of Conduct PDF, and the sharing images and favicon.

The fonts (Poppins, Quicksand, Pattaya) are downloaded from Google Fonts at build time and self-hosted, with metric-matched fallbacks (`fonts` in `astro.config.ts`). Astro caches them, and the resized images, in `node_modules/.astro/`, so a rebuild takes seconds; a first build takes about a minute.

#### Images

Import a photo from `src/assets/images/` (or a sharing image from `static/assets/images/`) and pass it to a component rather than writing an `<img>`: Astro reads its size from the file and writes the resized copies.

- `PageBanner` and `BannerPreload` for a page's banner: AVIF and WebP at 480, 768, 1200 and 1800 px wide, preloaded. `focus` sets where the photo is cropped from; with no image, the banner is plain maroon and needs no `BannerPreload`.
- `ContentPicture` for a photo in the content: AVIF, WebP and JPEG at 300, 500, 768 px and full size, lazy-loaded.
- `StaticPicture` for a logo or icon shown at a fixed size.

The encoder settings are `QUALITY` in `src/lib/images.ts`. Set them there and not in `astro.config.ts`: Astro's cache doesn't notice a change to the image service's settings and would keep serving the old files.

The homepage hero's video is not processed by Astro. It is served as it is from `static/assets/videos/`, in two cuts of the same muted loop: a portrait cut (4:5 or 9:16, 1080 px wide at most) for phones up to 599 px wide, and a landscape cut (16:9, 1920 × 1080 at most) for wider screens. Each cut comes in two encodings: AV1 in WebM for the browsers that can decode it, and H.264 in MP4 for the rest. `src/scripts/home-hero-video.ts` picks the cut and the encoding and loads it only when it plays: never with reduced motion or Save-Data, and only while the hero is on screen. It switches cut if the screen crosses 599 px, as when a tablet turns. Each cut has a still, shown until the video plays and instead of it: `src/assets/images/home-hero-poster-portrait.jpg` and `home-hero-poster-landscape.jpg`, which Astro turns into WebP. To replace a cut, keep the file names and encode it the same way, without sound, ending on its first frame so the loop has no seam.

Frame each cut for where the page shows it:

- **Portrait (phones):** the video fills the phone's width and the top 512 px of the hero, cropped from the top. Only about the top quarter of the frame is clear, above the copy, so keep the faces there. The pause button sits in the top-right corner.
- **Landscape (tablets and desktop):** on desktop the video fills the hero, darkened behind the copy (the left 40%) and behind the facts (along the bottom), and wide screens lose about the top and bottom 15%. Keep the faces between about 68% and 88% across, in the upper half. Tablets show the top 512 px, cropped at the sides around the point three quarters across.

The landscape cut has more than twice the pixels, so it is compressed harder (`-crf 31` and `-crf 44`), which keeps it under 5 MB with no visible loss behind the gradient:

```bash
cut=portrait; h264=28; av1=40   # the landscape cut: cut=landscape; h264=31; av1=44
ffmpeg -i clip.mp4 -an -c:v libx264 -preset slow -crf $h264 -pix_fmt yuv420p -movflags +faststart static/assets/videos/ukulele-tuesday-night-$cut.mp4
ffmpeg -i clip.mp4 -an -c:v libsvtav1 -preset 6 -crf $av1 -pix_fmt yuv420p static/assets/videos/ukulele-tuesday-night-$cut.webm
ffmpeg -ss 0.4 -i clip.mp4 -frames:v 1 -q:v 2 src/assets/images/home-hero-poster-$cut.jpg   # a sharp frame for the still
```

### Configuration

The build's switches, `ENABLE_ANALYTICS`, `ENABLE_CALENDAR` and `SONGBOOKS_SOURCE`, are declared in `env.schema` in `astro.config.ts`, with their defaults, and the code reads them from `astro:env/server`. `ENABLE_ANALYTICS` and `ENABLE_CALENDAR` take `true` or `false`: any other value fails the build. To add a switch, declare it there too.

#### Promo Banner

The site supports an optional promotional banner that appears at the very top of every page. Its content is in `src/components/PromoBanner.astro`.

**To display a promo banner:** uncomment the `<p class="promo-bar">` in `src/components/PromoBanner.astro` and write your message in it.

**To hide the banner:** comment it out again.

**Styling:** The banner uses the `.promo-bar` CSS class defined in `src/styles/site.css` with the site's maroon color scheme (#66023c).

#### Events Calendar

The homepage lists upcoming events from the "Ukulele Tuesday Public Events" Google Calendar, which Executive Committee members can edit. Changes show on the site within a few minutes.

When adding an event:

- Tag it in the description: `#playalong` (or `#jam`) for a play-along, `#concert` for a gig. Anything else shows as "Other".
- The next-session box shows the next timed event tagged `#playalong` (or `#jam`), whatever its venue or day, so a session moved to another pub or night just needs the tag. It names the event's location, or "Upstairs at The Stag's Head" for the Stag's, and links to directions from the event's location (the venue's name is the link), so make sure the location is filled in. A one-off play-along, such as at a festival, shows there too if it comes first. When the coming Tuesday has no session, the box turns maroon and says so.
- To cancel a week or a gig, delete it, or put "Cancelled" in its title.
- Google Calendar event colours are ignored ([#107](https://github.com/UkuleleTuesday/website/issues/107)).

The calendar function needs `GOOGLE_CALENDAR_API_KEY`. CI copies it from the repository secret into Netlify; for Netlify Dev, set it in `.env`. To build without the calendar, for example on a plain static server:

```bash
ENABLE_CALENDAR=false pnpm build
```

#### Songbook page

`/songbook/` lists the songbooks that the [songbook-generator](https://github.com/UkuleleTuesday/songbook-generator) publishes to the public `ukulele-tuesday-songbooks` Google Cloud Storage bucket. At build time, `src/lib/songbooks.ts` lists the bucket's folders (one per edition) and reads each one's `latest.json` (PDF, cover, title, subject, and the publish settings `visibility`, `pinned` and `featured_until`) and `changes.json` (the songs each publish added or removed). No credentials are needed. The records are validated against a schema, so a malformed `latest.json` fails the build with the edition and the field in the message (`src/content.config.ts`).

To publish, feature, pin or retire an edition, set it in the edition's config in the songbook-generator. `OVERRIDES` in `src/lib/songbooks.ts` is only for editions the generator doesn't manage, or to pull a book off the page in a hurry. The page lists public editions in this order:

1. editions on or before their `featured_until` day (Dublin time), the soonest-ending first;
2. pinned editions, by name;
3. the rest, the most recently updated first, where "updated" means the last publish that added or removed songs.

Featured and pinned editions, and editions updated in the last 30 days, are listed first; the rest go under "Show all songbooks". An edition updated in the last 7 days has its "Updated …" line in green. Each songbook is a row (two per line on wider screens, one on phones), and the current songbook, when it is listed first, leads with an "Open the songbook" button. Unlisted editions are not shown. `src/pages/songbook/index.astro` renders the page, and `src/scripts/songbook.ts` adds relative dates, the Share links and the "Songbook Download" Mixpanel event (also sent by the "Open the songbook" button).

Each book can be linked to as `/songbook/#<edition>`, for example `/songbook/#ukulele-hooley-2026`: the page scrolls to it, opening "Show all songbooks" if needed, and rings its cover. The Share link on each card's date line opens the phone's share sheet with that address, or copies it on a computer.

The build also adds (`src/integrations/songbook-redirects.ts`) a `/songbook/<edition>/` rule per edition, unlisted ones included, to `_redirects`: a 302 to that edition's current PDF, so every edition also has a stable link straight to its PDF (for QR codes and event pages). Other editions fall through to `songbooks.ukuleletuesday.ie/<edition>/`.

The bucket's covers are 1242 × 1755 PNGs of about 350 kB each, so they aren't hotlinked. Astro downloads each listed edition's cover and resizes it to 96, 128, 192 and 256 px wide, as AVIF and WebP (about 10 kB each; `src/components/SongbookCard.astro`). The page picks the size with `srcset` and `sizes`. A cover that fails to download is hotlinked from the bucket.

The bucket is read when the site is built, so the page shows the songbooks as they were at the last deploy. If the bucket can't be reached, the build still succeeds and the page links to the current songbook instead. To build from the test snapshot, or without songbooks:

```bash
SONGBOOKS_SOURCE=tests/fixtures/songbook-bucket.json pnpm build
SONGBOOKS_SOURCE=false pnpm build
```

#### Analytics (Mixpanel)

Mixpanel is only included in production builds (`ENABLE_ANALYTICS=true`, set by CI for deploys from `main`). It is the standard integration: `src/scripts/mixpanel.ts` bundles Mixpanel's loader snippet, unmodified, from the pinned `mixpanel-browser` package (`dist/mixpanel-jslib-snippet.min.js`), followed by `mixpanel.init(...)` with the project token and options, plus the two proxy settings Mixpanel documents, so the browser never talks to Mixpanel's own domains (tracking protection and ad blockers block them, which logged a CORS error on every page, see [#125](https://github.com/UkuleleTuesday/website/issues/125)):

- `MIXPANEL_CUSTOM_LIB_URL = '/mp-lib/mixpanel-2-latest.min.js'` (in `src/scripts/mixpanel-lib-url.ts`, which `mixpanel.ts` imports before the snippet, as the snippet reads it as soon as it runs): the SDK is fetched from our origin; `netlify.toml` proxies `/mp-lib/*` to `https://cdn.mxpnl.com/libs/`.
- `api_host: '/mp'`: events are sent to our origin; `netlify.toml` proxies `/mp/*` to Mixpanel's EU ingestion API (`https://api-eu.mixpanel.com`).

The init also sets `disable_persistence: true`, on purpose: Mixpanel then stores nothing on the visitor's device, so the site needs no cookie consent banner. The cost is that it cannot follow a visitor from one page to the next: page views and clicks are counted, but there are no sessions, journeys or funnels.

Astro minifies the script and, as it is under 4 KB, inlines it in each page's `<head>` as a module script, so it costs no extra request; a build without analytics has no Mixpanel code at all.

Neither proxy exists on the local static server, so `tests/analytics.spec.ts` and `tests/console-errors.spec.ts` stub them and serve the SDK from the `mixpanel-browser` package. As pull request builds leave Mixpanel out, `tests/analytics.spec.ts` bundles `src/scripts/mixpanel.ts` with esbuild and adds it to the page itself. To upgrade the snippet and the SDK the tests use, bump `mixpanel-browser` in `package.json`.

#### YouTube embeds

YouTube videos are embedded with [lite-youtube-embed](https://github.com/paulirish/lite-youtube-embed) (`<lite-youtube>`, v0.3.4, copied unmodified to `src/vendor/lite-youtube-embed/` together with its licence). The page shows only the video's poster and a play button; the real player is created on the privacy-enhanced `youtube-nocookie.com` domain when the visitor presses play. A full YouTube player costs about 1 MB of third-party JavaScript per video and logs a stream of console warnings before anyone has pressed play ([#125](https://github.com/UkuleleTuesday/website/issues/125)). Use the `YouTube` component (`src/components/YouTube.astro`) with the video's ID and title: it bundles the library's stylesheet and script with the pages that use it, and only those. Without JavaScript the play button is a plain link to the video on YouTube. To upgrade the library, copy `src/lite-yt-embed.js`, `src/lite-yt-embed.css` and `LICENSE` from the new release and update the version here. If a video really has to autoplay, use a plain `<iframe>` on `https://www.youtube-nocookie.com/embed/...`.

### CI and Deployment

GitHub Actions (`.github/workflows/ci.yml`) runs these stages:

Runs are grouped by workflow and branch or pull request. Only the latest run for a ref is kept; a new run cancels an older run still in progress.

1. **Build:** the pre-commit hooks on all files, `pnpm check`, then `pnpm build`. Astro's cache of resized images and fonts (`node_modules/.astro/`) is saved after every build and restored by the next one, so unchanged images aren't re-encoded; a change to `pnpm-lock.yaml` starts it afresh
2. **Test:** the functional Playwright tests in three browser projects, on pull requests (see [Running the Tests](#running-the-tests))
3. **Deploy Preview:** a Netlify preview for each pull request, linked in a comment. `netlify deploy` still runs Netlify's build, which bundles the functions and edge functions; its build command in `netlify.toml` only checks that `dist/` exists, or Netlify would detect Astro and try to build the site again
4. **Lighthouse:** Lighthouse CI against the built site, on pull requests (see below)
5. **Deploy Production:** every push to `main` is built, but deployed to Netlify only if what it would ship (`dist/`, `netlify/`, `netlify.toml`) differs from the live site. The job hashes those files and tags the deploy title with `[site:<hash>]`; if the live deploy's title already has the hash, the deploy is skipped and the log says so. To force a deploy (for example after changing only a secret or env var), run the CI workflow manually with `workflow_dispatch`; its `force` input defaults to true

The visual regression sweep runs on demand only (see [Visual Regression Testing](#visual-regression-testing-on-demand)).

Playwright jobs run in the `mcr.microsoft.com/playwright` image matching the `@playwright/test` version in `package.json`. After upgrading Playwright, regenerate the visual regression baselines.

### Lighthouse CI

Every pull request that affects an important page runs [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) against the built site, measuring performance, accessibility, best practices, and SEO.

**Which pages are audited:** the important pages are `/`, `/tuesday-session/`, `/songbook/` and `/book-us/`, which serve the top tasks. The `lighthouse` job compares the PR with its base branch and picks the pages:

- A shared file (`src/layouts/`, `src/components/`, `src/styles/`, `src/lib/`, `src/data/`, `src/vendor/`, `src/scripts/mobile-menu.ts`, the Mixpanel scripts in `src/scripts/`, `astro.config.ts`, `package.json`, `pnpm-lock.yaml`, `.lighthouserc.json`, `.github/workflows/ci.yml`) audits all important pages.
- A page's own file (`src/pages/<page>/index.astro`, `src/pages/index.astro`) audits that page, if it is important.
- A script or image under `src/scripts/` or `src/assets/` audits the important pages whose source names it.
- Any other file under `static/` audits the important pages whose built HTML refers to it.
- Anything else (docs, tests, other pages) audits nothing: the Lighthouse steps are skipped and the PR comment says so.

**Configuration:**

Lighthouse CI is configured in `.lighthouserc.json` at the project root. Performance, accessibility, best practices and SEO fail CI (`error`) below a score of 0.85 and show a warning below 0.9. The workflow passes the selected pages to `lhci autorun` with `--collect.url`, and posts a PR comment with one row per audited page (its representative run), which is updated in place on every new commit.

## Design System

[`DESIGN.md`](DESIGN.md) is the site's design system: colours, type, layout, components, voice and the rules for new pages, in the [DESIGN.md format](https://github.com/google-labs-code/design.md) that design and coding tools read. Its tokens live in [`design/ukulele-tuesday.tokens.json`](design/ukulele-tuesday.tokens.json), in the [W3C Design Tokens Format](https://www.designtokens.org/TR/2025.10/format/), which design tools such as Figma plugins, Style Dictionary and Tokens Studio can import.

The tokens file is the source. Two files are generated from it: DESIGN.md's front matter, and [`src/styles/tokens.css`](src/styles/tokens.css), which defines every token as a CSS variable named after its path (`color.brand.green` is `--color-brand-green`). The layout imports `tokens.css` before `site.css`. The font tokens name the plain families; the layout points them at Astro's self-hosted faces. `site.css` is moving onto the variables component by component ([#248](https://github.com/UkuleleTuesday/website/issues/248)); until a rule uses them, it repeats the value by hand.

To change a token, edit the tokens file, update any value `site.css` still repeats, then regenerate both files:

```bash
node design/sync-tokens.mjs
```

The `design-tokens-sync` pre-commit hook runs the same script with `--check`, and fails if a token is invalid, a generated file is out of date or edited by hand, or a token is unused: neither `site.css`, an `.astro` file nor another token refers to it. Breakpoints, component tokens and DESIGN.md's colour roles (`color.primary` and its siblings) are exempt.

The `stylelint` pre-commit hook keeps `site.css` and the `.astro` files' `<style>` blocks and `style` attributes on the tokens, with the rules in [`stylelint.config.mjs`](stylelint.config.mjs). It fails on any hex, named or `rgb()`-style colour, on a colour, font, font size, weight, line height, letter spacing, margin, padding, gap, radius or shadow that isn't a `var(--…)` (keywords such as `0`, `auto` and `inherit` are allowed), and on a `var()` that names no variable in `tokens.css`. A new colour or step means adding a token first, on purpose. To check one file by hand:

```bash
pnpm exec stylelint src/styles/site.css
```

For a value that has to stay literal, add a `/* stylelint-disable-next-line <rule> -- reason */` comment above it.

## Development

### Pre-commit Hooks

This project uses `pre-commit` for code linting and formatting. The hooks are defined in `.pre-commit-config.yaml` and run automatically on every commit after they have been installed: `design-tokens-sync` checks [the design tokens](#design-system), and `stylelint` checks that the CSS uses them. Both need Node. Type errors in the pages and components are caught by `pnpm check` instead, which CI runs too.

To install the hooks:

```bash
uvx pre-commit install
```

To run the hooks on all files at any time:

```bash
uvx pre-commit run --all-files
```

### Running the Tests

The functional [Playwright](https://playwright.dev/) suites in `tests/` cover SEO data, mobile navigation, the plus and minus on every disclosure, the calendar, the donate flow, the contact form, the WhatsApp gate, YouTube embeds, analytics and a console-errors check on every page. CI runs them on every pull request in three projects: `chromium`, `Android (Chrome, Pixel 7)` and `iOS (Mobile Safari, iPhone 13)`.

They test the built site in `dist/`, so build it first:

```bash
pnpm install                  # also installs the Playwright browsers
pnpm build
pnpm playwright test
```

Playwright serves `dist/` on port 8000 itself with `astro preview` (see `playwright.config.ts`), or reuses a server already running there. The tests list the pages from `src/pages/`, so a new page is covered by the SEO, sitemap and console-errors checks without editing them.

To run one project, one file or one page:

```bash
pnpm playwright test --project="chromium" tests/seo.spec.ts --grep "index.html"
```

A full run takes a few minutes. It does not include the visual regression suite, described next.

### Visual Regression Testing (on demand)

The [Playwright](https://playwright.dev/) suite in `tests/snapshots.spec.ts` takes full-page screenshots of every page and compares them against the baselines in `tests/snapshots.spec.ts-snapshots/`. It is **not part of pull request CI**: `playwright.config.ts` ignores it unless `VRT=1` is set, so `pnpm playwright test` only runs the functional suites (SEO, navigation, calendar, donate).

**Running it**

The suite runs on demand via **Actions → Visual Regression** (`.github/workflows/visual-regression.yml`), which builds the site exactly like CI:

- mode `check` runs the sweep against the committed baselines and reports — useful before merging a CSS or template refactor.
- mode `update` regenerates every baseline and pushes a `chore: update visual regression baselines` commit to the selected branch. Review the changed PNGs like any other change. The push uses `GITHUB_TOKEN`, which does not retrigger the branch's CI checks.

Baselines must be generated on Linux with the pinned Playwright browser builds, so always update them through the workflow. A local run is only useful for a quick look, and its snapshots must not be committed:

```bash
VRT=1 pnpm playwright test tests/snapshots.spec.ts
```

**Hiding Dynamic Content**

To keep snapshots stable, dynamic or non-deterministic content (like embedded calendars or videos) is hidden during screenshots by `tests/utils/snapshot.css`, which Playwright injects into every page when a snapshot is taken.

### Running Locally

[Netlify Dev CLI](https://docs.netlify.com/api-and-cli-guides/cli-guides/local-development/) replicates the full Netlify production environment locally, including Functions, Edge Functions, redirects, and custom headers. This is the recommended way to run the site locally.

**1. Set up environment variables:**

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env` with the required API keys (ask a team member for secret values). The `BMC_URL` and `BMC_DEFAULT_UTMS` variables already have sensible defaults in the example file.

**2. Build the site:**

```bash
pnpm build
```

**3. Start Netlify Dev:**

```bash
netlify dev
```

The site will be available at `http://localhost:8888`.

**What Netlify Dev provides:**

- ✅ Netlify Functions served at `/.netlify/functions/` (powers the Events Calendar)
- ✅ Edge Functions at their configured paths (`/donate`, `/donate-qr`, `/support-us`)
- ✅ Environment variables from `.env` loaded automatically
- ✅ Netlify redirect rules applied
- ✅ Custom response headers applied

**Limitations and caveats:**

- Edge Functions run in a Deno runtime; minor behavioural differences from production are possible.
- Netlify Dev serves the built `dist/` (`framework = "#static"` in `netlify.toml`), so it does not rebuild when a file changes: re-run `pnpm build`. For quick edits to pages and styles, `pnpm dev` reloads as you type, but without the functions, edge functions and redirects.

#### Fallback: Simple Static Server

If you only need to check static content (HTML, CSS, JS) without dynamic features, Astro's own server is enough, either the dev server with hot reload or a preview of the build:

```bash
pnpm dev                       # http://localhost:4321, rebuilds as you edit
pnpm build && pnpm preview     # the built dist/, on http://localhost:4321
```

> **Note:** These servers do **not** run Netlify Functions or Edge Functions, so features like the Events Calendar, WhatsApp gate, and donate redirects will **not** work.

### Troubleshooting

- **Tests or the local server can't find pages, or serve old ones:** `dist/` is missing or stale; run `pnpm build`.
- **The build fails on a songbook:** the message names the edition and the field of its `latest.json` that doesn't match the schema in `src/lib/songbooks.ts`. Fix the record in the songbook-generator, or build without the bucket (`SONGBOOKS_SOURCE=false`).
- **A changed image still shows the old version:** Astro's image cache keys on the transform, not on the service settings; delete `node_modules/.astro/` and rebuild.
- **The build fails to fetch the fonts:** they are downloaded from Google Fonts on the first build; check the network, or reuse a `node_modules/.astro/` from an earlier build.
- **The build fails with `EnvInvalidVariables`:** a variable in `env.schema` (`astro.config.ts`) has a value it doesn't accept, such as `ENABLE_ANALYTICS=1`; use `true` or `false`.
- **Pre-commit fails:** run `uvx pre-commit run --all-files` to see the issues.
- **Server won't start:** check that port 8888 (Netlify Dev), 4321 (Astro) or 8000 (the test server) is free. `astro preview` refuses to start while another preview runs: `pnpm exec astro preview stop` stops it.
- **Astro refuses to run:** it needs Node 22.23.4 or later (`node -v`).
- **Netlify Dev: calendar not loading:** set `GOOGLE_CALENDAR_API_KEY` in `.env` and check the browser console for errors from `/.netlify/functions/calendar`.
