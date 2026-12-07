---
# Generated from design/ukulele-tuesday.tokens.json by design/sync-tokens.mjs.
# Edit the tokens file, then run: node design/sync-tokens.mjs
version: "alpha"
name: "Ukulele Tuesday"
description: "Ukulele Tuesday website: a warm, photo-led community site in brand green and maroon, with a script H1 and pill buttons."
colors:
  primary: "#006566"
  secondary: "#66023c"
  tertiary: "#efa537"
  neutral: "#ffffff"
  brand:
    green: "#006566"
    maroon: "#66023c"
    orange: "#efa537"
    teal: "#1db1ad"
  tint:
    orange: "#fdf4e6"
    maroon: "#f7eef3"
  ink:
    heading: "#293340"
    body: "#6d7783"
    muted: "#555555"
    on-color: "#ffffff"
  surface:
    page: "#ffffff"
    subtle: "#f9f9f9"
    hero: "#003a3b"
  line:
    hairline: "#dfe3e6"
    control: "#8a94a0"
    on-color: "rgba(255, 255, 255, 0.2)"
  overlay:
    banner-top: "rgba(102, 2, 60, 0.55)"
    banner-bottom: "rgba(0, 0, 0, 0.65)"
  footer:
    ground: "#1e2228"
    sub-ground: "#191a1b"
    ink: "#aeb7c1"
    icon: "#6d7783"
  role:
    link: "#293340"
    link-underline: "#efa537"
    link-hover: "#66023c"
    focus: "#006566"
    focus-on-color: "#ffffff"
    selection: "#efa537"
  event:
    play-along: "#efa537"
    concert: "#66023c"
    other: "#1db1ad"
typography:
  display:
    fontFamily: "Pattaya"
    fontSize: "60px"
    fontWeight: 400
    lineHeight: "72px"
  display-tablet:
    fontFamily: "Pattaya"
    fontSize: "48px"
    fontWeight: 400
    lineHeight: "56px"
  display-phone:
    fontFamily: "Pattaya"
    fontSize: "36px"
    fontWeight: 400
    lineHeight: "44px"
  display-hero:
    fontFamily: "Pattaya"
    fontSize: "112px"
    fontWeight: 400
    lineHeight: "116px"
  display-hero-phone:
    fontFamily: "Pattaya"
    fontSize: "68px"
    fontWeight: 400
    lineHeight: "76px"
  heading-xl:
    fontFamily: "Quicksand"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: "44px"
  heading-l:
    fontFamily: "Quicksand"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: "36px"
  heading-l-phone:
    fontFamily: "Quicksand"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: "32px"
  heading-m:
    fontFamily: "Poppins"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "28px"
  lead:
    fontFamily: "Poppins"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "28px"
  body:
    fontFamily: "Poppins"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  small:
    fontFamily: "Poppins"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  label:
    fontFamily: "Poppins"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: "20px"
    letterSpacing: "0.5px"
  label-s:
    fontFamily: "Poppins"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "16px"
rounded:
  small: "4px"
  large: "12px"
  pill: "100px"
spacing:
  "4": "4px"
  "8": "8px"
  "12": "12px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
  "32": "32px"
  "40": "40px"
  "48": "48px"
  "64": "64px"
  "80": "80px"
  "96": "96px"
  "128": "128px"
motion:
  quick:
    duration: "200ms"
    timingFunction: "cubic-bezier(0.42, 0, 0.58, 1)"
  card:
    duration: "300ms"
    timingFunction: "cubic-bezier(0.25, 0.1, 0.25, 1)"
components:
  button-primary:
    backgroundColor: "{colors.brand.green}"
    textColor: "{colors.ink.on-color}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "{spacing.16}"
  button-secondary:
    backgroundColor: "{colors.surface.page}"
    textColor: "{colors.brand.green}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "{spacing.16}"
  button-on-color:
    backgroundColor: "{colors.surface.page}"
    textColor: "{colors.brand.maroon}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "{spacing.16}"
  card:
    backgroundColor: "{colors.tint.orange}"
    textColor: "{colors.ink.heading}"
    typography: "{typography.heading-m}"
    rounded: "{rounded.small}"
    padding: "{spacing.12}"
  band:
    backgroundColor: "{colors.brand.maroon}"
    textColor: "{colors.ink.on-color}"
    typography: "{typography.heading-l}"
    padding: "{spacing.48}"
  input:
    backgroundColor: "{colors.surface.page}"
    textColor: "{colors.ink.body}"
    typography: "{typography.body}"
---

# Ukulele Tuesday Design System

The look and rules of [ukuleletuesday.ie](https://www.ukuleletuesday.ie/), in the [DESIGN.md format](https://github.com/google-labs-code/design.md). The front matter above is generated from `design/ukulele-tuesday.tokens.json`, the same tokens in the [W3C Design Tokens Format](https://www.designtokens.org/TR/2025.10/format/) (2025.10). That file is the source: edit it, then run `node design/sync-tokens.mjs`. Token names below are the tokens file's paths, such as `color.brand.green` or `typography.heading-l`.

The same script writes `src/styles/tokens.css`, every token as a CSS variable named after its path: `color.brand.green` is `var(--color-brand-green)`, `typography.heading-l` is `--typography-heading-l-font-size` and its siblings, `space.16` is `var(--space-16)`. Use the variables in new CSS, and pick the nearest step of a scale rather than an exact pixel value: the system stays small on purpose.

## Overview

Ukulele Tuesday runs a free weekly play-along in central Dublin and plays as a band at concerts and festivals. The site is built around five top tasks: come to a session, use the songbook, book us, support us, join the community. Every page and component exists to get a visitor through one of them, starting on a phone in the pub. What goes on the site, and where, is decided by the README's [Purpose](README.md#purpose); this file covers how it looks and reads.

The look is a warm, photo-led community site: real photos of people playing, a script H1 over a maroon-tinted photo, white pages with one centred column, brand-green pill buttons, thick coloured frames round photos, hairlines for structure, and a maroon band with a hand-drawn wave at the foot of the page.

**Build like the homepage and Book Us.** They're the two reference pages. New and reworked pages take their structure from them:

- **Open with the page banner.** Every page starts with `PageBanner`: a literal H1 and, optionally, one plain subtitle saying what the page offers. The homepage is the exception: it opens with its video hero (see Components).
- **One centred column.** Content sits in one column (`size.home-column` 900px on the homepage, `size.offer-column` 820px on Book Us, `size.session-column` 790px on the Play-Along Session page), in the same order on phone and desktop. No two-column rows that leave gaps where copy and media differ in height.
- **Sections open with an H2 over a hairline.** The homepage's section header: `typography.heading-l` in `color.ink.heading`, a `color.line.hairline` rule under it, and room on the right for a legend or a link.
- **Proof next to the decision.** A framed photo or video with a caption, right after the heading it supports.
- **Facts as facts.** Short lines joined with "·", or rows behind a disclosure, drawn with hairlines rather than boxes.
- **End in a colour band that does something.** The `color.brand.maroon` band, entered through the wave, holds the page's last calls to action (homepage) or the enquiry form (Book Us).

## Colors

- **Brand:** `color.brand.green` is the primary colour: the header, the phone menu, every button and the focus ring. `color.brand.maroon` is the secondary: banners, bands, the promo bar and hover states. `color.brand.orange` is an accent: the link underline, input focus, the orange photo frame and play-along events. `color.brand.teal` is the logo mark's colour and marks "Other" events; nothing else.
- **Grounds:** the page is `color.surface.page` (white); the one grey ground is `color.surface.subtle`. Colour comes in full-width areas only: the green header, the tinted page banner, the homepage hero's deep green (`color.surface.hero`), maroon bands, the dark footer, and the photo frames. Tints sit only behind live calendar facts: `color.tint.orange` for the next session, `color.tint.maroon` when there's no session this Tuesday.
- **Text:** three inks. `color.ink.heading` for headings, bold lead-ins, event titles and links; `color.ink.body` for running text, on white only; `color.ink.muted` for secondary text on grey and tints. `color.ink.on-color` (white) on green, maroon, the footer and photos.
- **Lines:** `color.line.hairline` for every structural rule, `color.line.control` (3.08:1) for input borders, `color.line.on-color` between items on green.
- **Links:** every text link is dark `color.role.link` with a `color.role.link-underline` (orange) underline, `border.thin` (2px) thick and `size.link-underline-offset` (3px) below the text. On hover the text and underline both turn `color.role.link-hover` (maroon). The orange marks the link; the dark text carries the contrast (12.79:1 on white), so links read on white, tints and grey alike. Buttons, the nav, the footer and the promo bar have their own link styles.
- **Events** are coded `color.event.play-along` (orange), `color.event.concert` (maroon) and `color.event.other` (teal), and always carry a legend and a title, so colour is never the only cue.
- **Footer:** `color.footer.ground` and `color.footer.sub-ground`, with `color.footer.ink` text.

White on orange is 2.08:1 and white on teal 2.64:1, so neither ever sits under white text. The other way round works: orange text on `color.surface.hero` is 6.06:1, which is why the hero's script line and facts are orange.

## Typography

Three Google Fonts, self-hosted by Astro (`fonts` in `astro.config.ts`) with only these weights, `display=swap` and metric-matched fallbacks; `src/layouts/Base.astro` preloads Poppins 400 and Pattaya. Don't add weights. Ten styles:

| Style | Size/line | Font | For |
|---|---|---|---|
| `display` | 60/72, `display-tablet` 48/56 at 1080px, `display-phone` 36/44 at 767px | Pattaya 400 | The page-banner H1, white on the photo; the homepage hero's "Every Tuesday" on phones |
| `display-hero` | 112/116, `display-hero-phone` 68/76 at 1180px | Pattaya 400 | The homepage hero's "Every Tuesday", in orange |
| `heading-xl` | 36/44 | Quicksand 700 | The Book Us enquiry band heading and the homepage hero's facts |
| `heading-l` | 30/36, `heading-l-phone` 24/32 at 767px | Quicksand 700 | H2s: section, offer and band headings; the first line of the homepage H1 |
| `heading-m` | 20/28 | Poppins 700 | The next-session headline, phone-menu items |
| `lead` | 18/28 | Poppins | Banner subtitles; bold for H5s, medium for event titles |
| `body` | 16/24 | Poppins 400 | All running text; paragraphs 16px apart |
| `small` | 14/20 | Poppins 400 | Secondary lines; italic for captions |
| `label` | 14/20, 0.5px tracking | Poppins 700 | Buttons, form submit, nav and footer titles, uppercase |
| `label-s` | 12/16 | Poppins 600 | Weekday and month in a calendar date, uppercase |

Weights and styles beyond the token's (bold H5s, italic captions, uppercase labels) are set in CSS: write labels in normal case in the markup.

## Layout

- **Spacing** is a 13-step scale on a 4px grid: `space.4`, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 and 128. Use the nearest step; add one only if a layout truly needs it. `space.16` is the gutter and the default gap.
- **Container:** `size.container` (1250px), with 40px side padding, or 16px at 767px and below.
- **Columns:** the homepage's sections sit in `size.home-column` (900px), its hero in `size.container`, at least `size.hero-min-height` (760px) tall on desktop, the Songbook panel in `size.session-panel` (980px), Book Us in `size.offer-column` (820px), the Play-Along Session page in `size.session-column` (790px). Banner text is at most `size.banner-content` (1040px) wide, and a subtitle at most `size.lead` (640px).
- **Rhythm:** a page banner has 64px of padding top and bottom (40px on phones) and 48px under it (32px). Homepage sections start 80px apart (48px on phones). Content elements are 32px apart, offers 40px. Bands pad 48px on top and 64px below, plus room for the wave: the homepage and enquiry bands start 96px down.
- **Breakpoints** (max-width): `breakpoint.header-icons` 1180px (the header's social icons step out), `breakpoint.banner-type` 1080px (the H1 shrinks), `breakpoint.nav` 978px (phone header and menu; the homepage hero's video moves behind its copy), `breakpoint.columns` 767px (columns stack, buttons go full width), `breakpoint.hero-cut` 599px (the homepage hero plays its portrait cut instead of its landscape one). Design for the phone first. Breakpoints have no CSS variables, because variables don't work in `@media` queries: write the px value.

## Elevation & Depth

The site is flat. Depth only shows where something sits over something else, in two shadows:

- `shadow.raised`: panels lifted over the banner, the Songbook panel and the Play-Along card.
- `shadow.subtle`: a primary button at rest (it goes on hover), the header, a calendar card on hover.

Don't add new ones, coloured shadows or text shadows: the banner's tint is dark enough for the white H1 without one.

## Shapes

- **Pills for actions.** Every button and form submit uses `radius.pill`, with a `border.thin` (2px) border so filled and outline buttons line up.
- **Frames for media.** Photos and videos sit in a `border.frame` (16px) coloured frame with `radius.large` (12px) corners, in green, orange or maroon, rotating down the page. Homepage photos are cropped to 16:9. The homepage hero's video is the exception: it fills the hero, unframed.
- **Panels** share the large radius: the Songbook panel is white with `radius.large` corners.
- **Bars for calendar facts.** A `border.accent` (4px) left bar in the event colour, with `radius.small` (4px) corners.
- **Hairlines for structure.** `color.line.hairline` at `border.hairline` (1px): section headers, homepage event rows, the Songbook panel's rows and offer details. On the homepage hero, `color.line.on-color` sets the facts apart.
- **The wave.** The hand-drawn wave (`src/components/ShapeDivider.astro`, `size.wave` 50px high, in page white) opens a maroon band at the top. It's the only decorative shape. Don't add others.

## Motion & Micro-interaction

- `transition.quick` (200ms ease-in-out) for buttons, links and inputs; `transition.card` (300ms ease) for calendar cards and the menu button's turn into an X. No entrance animations.
- **Video:** the homepage hero's muted loop is the only moving picture. It plays only while on screen, never for reduced motion or Save-Data (the poster stays instead, and the button starts it), and always has a Pause button (WCAG 2.2.2). No sound, no controls, nothing else autoplays.
- **Hover:** a primary button goes green → maroon and loses its shadow; a secondary button fills green; the on-colour buttons swap fill and outline on the maroon band. Text links turn maroon, text and underline together. Nav labels stay white and underline. The offer-details summary goes green.
- **Focus:** a `border.thin` solid outline offset by 2px, in `color.role.focus` (green) on white and `color.role.focus-on-color` (white) on green, maroon or the footer. The base theme removes outlines, so add the focus ring back wherever you touch a control. Inputs also turn their border orange on focus.
- **Disclosures:** every disclosure (offer details, "Show all songbooks", expandable events) shows a `color.brand.green` `plus` icon at the right of its row that turns to `minus` when open. Expandable events also work with Enter and Space.

## Voice & Content Strategy

- **Literal where the visitor decides, playful where they read.** H1s, page titles, menu labels, buttons and meta descriptions use the words people search for: "Dublin’s free weekly ukulele play-along", "Book Us", "Open the songbook". Save the voice for body copy: "Play, sing, or just soak up the chaos", "if your dog ate your ukulele", "the same craic".
- **We and you.** "We" is the group; "you" is the visitor. Warm, direct, a little cheeky, never corporate.
- **Answer the first-timer first.** When, where, is it free, is it on this week, as facts: "Every Tuesday, 8pm to 10:30pm. Free, no tickets, no need to book, all levels welcome." Join facts with a middle dot: "Free · Weekly · Dublin".
- **Don't name the venue in fixed copy.** The venue changes (December 2026 is at The Wild Duck). The calendar fills in this week's venue, and the fallback says "Central Dublin" and points to WhatsApp.
- **Irish/British English** (en-GB): customise, organisers, colour. Typographic apostrophes and quotes (’ “ ”). Times read "8pm" in copy.
- **Sentence case** for new headings and buttons: "Upcoming sessions and gigs", "Book us for your event", "Help keep Tuesdays free". Buttons start with a verb: "Open the songbook", "Support us", "Join on WhatsApp". The exceptions are "Book Us" and "Support Us" in the menu and footer and the Book Us page title; change those together, so the label matches the page.
- **Captions** say who, where and when: "Ukulele Tuesday on stage at Galway Uke Fest 2024".
- **Emoji:** rare, at most one, never in headings or buttons. Use an icon, not an emoji, to mark a fact such as a place or a time.
- **Don't** greet or try to be clever where the visitor needs a literal answer: the H1, a page title, a button label.

## Imagery and Iconography

- **Photos** are real photos of the group: crowds playing along, the band on stage, members leading workshops, mid-song, with ukuleles visible and warm light. Never stock or illustration. In content they're always framed and captioned, with alt text that describes the scene. Masters are JPEGs in `src/assets/images/`; Astro makes the AVIF and WebP versions at build time, at 300, 500 and 768w and full size for content or 480, 768, 1200 and 1800w for banners (README, Images).
- **Banners** are 1800px-wide photos named `banner-*.jpg`, shown under the maroon-to-black tint. The prefix is what gets them their banner sizes. When a photo's subject doesn't survive the wide desktop crop, pass `page_banner()` a separate `wide_image` crop for 768px and up.
- **Logo:** `ut-logo-white-green.png` (the white script wordmark with the teal "T" mark) in the header on green, at most `size.logo` wide (`size.logo-phone` on phones). The "T" mark alone (`ut-icon-white-green-header-1.png`) sits in the footer; `ut-icon-white-green.png` is the favicon. The logo only goes on green or the dark footer, where its white reads. Never redraw, recolour or stretch it. There's no dark version: on white, set the name in type.
- **Social icons:** the five brand logos (Instagram, Facebook, WhatsApp, Tripadvisor, YouTube), as inline Simple Icons SVG from `src/components/SocialIcons.astro` (paths in `src/data/social-icons.ts`), `size.icon` (16px), `fill: currentColor`, white on the green header and `color.footer.icon` in the footer, each with a title and an aria-label.
- **UI icons:** [Lucide](https://lucide.dev) line icons, rendered as inline SVG at build time by `src/components/Icon.astro` (from the `@lucide/astro` package): `size.icon` (16px), a 2px round stroke in `currentColor`, decorative (`aria-hidden`) beside words that carry the meaning. Two jobs only. On calendar facts: `clock` before an event's time and `map-pin` before its location and before the venue's name on the next-session card. On rows, as the mark at the right edge that says what a tap does (`RowMark`, at `size.icon-row`): `plus` and `minus` on disclosures, `arrow-down` on jump rows. Add an icon only where it tells apart facts that words alone run together or marks what a row does, and register it in `Icon.astro` first. Buttons, the nav and Share links stay text. The homepage hero adds `pause` / `play` on the video's control, the only icon-only button (it keeps its label for screen readers). No icon font, and no text glyphs or emoji standing in for icons: they fall back to whatever font the platform has.

## Components

Each component is an Astro component in `src/components/` plus its CSS in `src/styles/site.css`: there's no component library. Names in brackets are the front matter's `components` entries, kept for the few components worth a token set.

- **Page banner**: `PageBanner` (`src/components/PageBanner.astro`), on every page. A full-bleed responsive `<picture>` under a gradient from `color.overlay.banner-top` to `color.overlay.banner-bottom`, on a maroon fallback. The H1 in `typography.display`, centred and white, with an optional `.banner-subtitle` in `typography.lead`. Pass the imported image and `sizes`, and put a `BannerPreload` with the same ones in the layout's `head` slot. The crop is `center 30%`; set `focus` (an `object-position`) where the photo's subject sits elsewhere, so it stays in frame at every banner height. Without an image the banner is the gradient on its maroon fallback alone, with no preload: a page uses that until a photo of what it is about exists, because no photo beats the wrong photo. The homepage and Play-Along pages add a modifier for more room under the H1, where a panel overlaps.
- **Homepage hero**: the homepage's first screen, on `color.surface.hero`, in place of a page banner, as drawn in the bold-concept mockup. The H1 in two lines ("Dublin’s free ukulele play-along" in white `typography.heading-l`, "Every Tuesday" in orange `typography.display-hero`), a `lead` line of voice, the next-session card, two buttons ("Open the songbook" `.button-accent`, "What to expect" `.button-outline-light`), then the first-timer's facts as a scoreboard (Free · Weekly · Dublin in orange `typography.heading-xl`, each over a `body` line, under a `color.line.on-color` rule). Behind it all, a muted video of a Tuesday night, in two cuts of one edit: landscape above `breakpoint.hero-cut`, portrait at and below it. On desktop the hero is at least `size.hero-min-height` tall and the video fills it (mockup option 1): the copy, at most `size.lead` wide apart from the H1, sits on the left over a deep green gradient (94% at the left edge, 82% at 40%, 30% at 75%, 15% at the right), the facts span the bottom over a second gradient rising from it (85% to clear at 35% up), and the Pause/Play control (icon and label) sits bottom right. The caption names the video for screen readers only. At 978px and below the video fills the top 512px of the hero behind the copy, cropped from its top, where the cut keeps its action: nearly clear at the top, darkening fast from 128px to 288px, so the copy starts 256px down on the deep green and a phone's first screen holds the H1, facts, card and both buttons. Tablets crop the landscape cut at the sides around the point three quarters across, where it keeps its faces. Its Pause/Play turns into a 44px round icon button, top right. On phones (767px) the facts move straight under the H1, the line of voice goes, and "Every Tuesday" drops to `typography.display`. The cuts live in `static/assets/videos/` and their stills in `src/assets/images/home-hero-poster-portrait.jpg` and `-landscape.jpg`; how to frame each is in the README (Images).
- **Next-session card** (`card`): `.next-event.next-session`, filled by `src/scripts/calendar.ts` (homepage and Play-Along Session page). A `typography.heading-m` headline, a detail line whose venue name, after a `map-pin` icon, is the directions link (the venue's place only: "The Stag's Head", not "Upstairs at"), or a "This week’s venue is on WhatsApp" text link on the homepage until the calendar answers; no separate directions line or button. It sits on `color.tint.orange` with a 4px orange bar, at least `size.session-card-min-height` (80px) high so filling it doesn't move the page. When there's no session this Tuesday it turns maroon (`data-state="skipped"`). Its built-in text must always read true without JavaScript.
- **Buttons** (`button-primary`, `button-secondary`, `button-on-color`): `.button` plus one kind. Primary is green with white text; secondary is white with a green outline, for the second action beside a primary; `.button-light` (white) and `.button-outline-light` (white outline) are for the maroon band; `.button-accent` (orange with `color.ink.heading`, 6.16:1) is for the homepage hero's deep green only. All are pills in `typography.label` with 16px × 32px padding, full width at 767px and below. Use one primary per block. Never put white text on orange or teal.
- **Form submit**: the contact and WhatsApp forms' "Send", styled as a primary button: a green pill with an uppercase `typography.label` that turns maroon on hover. On the maroon band it's white with maroon text instead (`.section-maroon` rules in `site.css`).
- **Section header**: `.home-section-header`, an H2 over a hairline with an optional legend or link on the right. Use it to open every homepage-style section.
- **Calendar event**: `.calendar-event`, built by `calendar.js` from the public Google Calendar: a date block (weekday and month in `typography.label-s`, day in `typography.heading-l-phone`) beside the title, time (after a `clock` icon), location (after a `map-pin` icon) and an expandable description, with a 4px left bar in the event colour and a legend (`.calendar-legend`, 20 × 4px swatches) above the list. On the homepage the events are hairline-ruled rows rather than grey cards. The rows are built in the browser, so `calendar.js` copies their icons from the page's `<template id="calendar-icons">`, which `Icon.astro` renders. "Show more events" is a secondary button.
- **Framed media**: a photo through `ContentPicture` or a video through `YouTube`, in `OfferMedia` on the offer pages, inside a coloured frame (`.home-frame`, `.img-border-green`, `.img-border-yellow`, `.img-border-maroon`, `.youtube-embed`), with an italic `typography.small` caption under it. Don't frame logos or decorative images.
- **Rows**: one hairline-ruled row with a bold `body` label in `color.ink.heading` and an icon at the right edge (`RowMark`, `src/components/RowMark.astro`) in `color.brand.green` at `size.icon-row`, saying what a tap does. `space.12` above and below, so it's at least 44px to tap. The label turns green on hover, and focus draws the `color.role.focus` ring. Two kinds share it, and a new kind of row should too rather than invent its own look:
  - **Disclosure row**: the `<summary>` of a `<details>` (`.offer-details`, `.songbook-archive`), showing `plus` closed and `minus` open; it opens in place. Expandable calendar events use the same mark.
  - **Jump row**: `JumpRow` (`.jump-row`) inside a `.jump-list`, a link to a section further down the page, showing `arrow-down`. The whole row is the link, so it isn't underlined like a text link; an optional second line in `color.ink.body` says what's there. Used for Book Us's overview of the offers.
  Text links stay text links: a link inside a sentence or a section header keeps the orange underline.
- **Offer row and offer details**: Book Us's building block, one offer in the 820px column: an H2, a bold `.offer-lead` line (`OfferRow`'s `lead`) saying what the offer is, how long it runs and, where it matters, what it costs, framed proof with caption, one short paragraph, a `<details class="offer-details">` with label-and-value rows between hairlines (Where · You provide · We provide · Cost, as they apply), then a closing link to the form ("Ask about the band"). The page opens with an overview of the offers: a section header with "Skip to the form" and a jump row per offer. The Play-Along Session FAQ uses the same disclosure.
- **Songbook grid**: the Songbook page's list, in a white panel, with `radius.large` and `shadow.raised`, that overlaps the banner (`hero-banner-overlap`). Each book is a row between hairlines: a `space.96` cover on the left (A4 portrait, flat, with a hairline edge and `radius.small` corners), with the title in body type, a date line ("Updated … · Share") and the subject in full beside it. The cover and title open the PDF together. Rows sit two per line in the panel, one per line at 767px and below. The current songbook leads across the whole panel, with a `space.128` cover, a "This week’s songbook" label in `typography.label-s`, its title in `typography.lead`, and a primary "Open the songbook" button (full width on phones). A book changed in the last 7 days has its date line in `color.brand.green` semibold, not a badge: nothing sits on the cover art. Older books sit behind "Show all songbooks", a disclosure row like the offer details. Each "Share" is a text link at the end of the date line, padded to 44px tall to tap without moving the line, and hands out `/songbook/#<edition>`; the card it targets gets a `color.role.focus` ring round its cover.
- **Colour band** (`band`): `.section-maroon`, a full-width maroon band with the wave on top. On the homepage it holds two calls to action ("Help keep Tuesdays free" with a light button, "Join the community" with an outline-light button); on the Songbook page, one ("Free, and always will be" with a light button); on Book Us it holds the enquiry form under "Tell us about your event" (`typography.heading-xl`). One per page, at the end. The teal statement bands are gone: don't bring them back.
- **Contact form** (`input`): `ContactForm` (`src/components/ContactForm.astro`), the Netlify "contact" form, at the foot of Book Us and Contact us in `EnquiryBand`: name, email, "What are you enquiring about?" and message, in white inputs with `color.line.control` borders. Pass `enquiryOptions` to change the choices. Keep the field names, especially `enquiry-type`, the same on every page: Netlify registers them from the built HTML and booking demand is counted by it.
- **Header and phone menu**: `src/components/Header.astro`, its links in `src/data/site.ts`. A 90px green bar, which scrolls away with the page, with the wordmark, five task links (Play-Along Session, Songbook, Book Us, Support Us, Community) in white `typography.label`, underlined in orange for the current page and in white on hover or focus, and white social icons, all above a `color.line.hairline` rule. At 978px and below it's a 60px bar with the wordmark and a menu button, opening a green menu with large white `typography.heading-m` items between `color.line.on-color` rules, which adds Contact us. Every item must serve a top task.
- **Footer**: `src/components/Footer.astro`. Two link lists ("Ukulele Tuesday": the four tasks; "Get In Touch": contact, WhatsApp, Code of Conduct) and the "T" mark on `color.footer.ground`, then a strip with the copyright and social icons. A page that shows someone else's photos or footage credits them under the copyright, in `small` (`Base`'s `credit`): the homepage reads "Media credits: @abbydankmusic" for Abby Dank's footage in its video, as she asked. Footer links are underlined in `color.footer.ink` and turn white. No session time or venue: they change.
- **Promo bar**: `src/components/PromoBanner.astro`, one sentence and at most one link in white `typography.small` on maroon above the header. Leave it commented out to hide it, as it is now.

## Accessibility

Text meets WCAG AA 4.5:1 (3:1 for icons, control borders and text from 24px). These pairs on the site still fall short:

- `color.event.other` (teal) and `color.event.play-along` (orange) bars on `color.surface.subtle`: 2.51:1 and 1.97:1 (#256). The legend and title carry the type.
- `color.footer.icon` on `color.footer.sub-ground`: 3.83:1, fine for icons only.

`color.ink.body` is 4.55:1 on white and 4.32:1 on `color.surface.subtle`: keep it on white, and use `color.ink.muted` on grey.

## Do's and Don'ts

- **Do** open every page with the page banner and a literal H1 (the homepage: its hero).
- **Do** keep one centred column, in the same order at every width.
- **Do** use green buttons on white and white buttons on maroon, with one primary per block.
- **Do** frame and caption every content photo, and rotate frame colours down a page.
- **Do** add the focus ring back to any control you style.
- **Do** use the `tokens.css` variables in new CSS, at the nearest step of each scale. Change a value in `design/ukulele-tuesday.tokens.json`, then run `node design/sync-tokens.mjs`; never edit `tokens.css` by hand.
- **Don't** write a raw colour, font, font size, weight, line height, letter spacing, margin, padding, gap, radius or shadow in `site.css` or a template: the Stylelint pre-commit hook fails on it, and so does `design-tokens-sync` on a token nothing uses. A new value means a new token first, on purpose.
- **Don't** add a token for a one-off value: snap to the scale.
- **Don't** put white text on orange or teal, or `color.ink.body` on grey or tints.
- **Don't** use Pattaya for anything but the H1.
- **Don't** name the session venue in fixed copy.
- **Don't** add icons, shadows, gradients or shapes beyond the ones above.
