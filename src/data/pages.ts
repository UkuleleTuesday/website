/**
 * Every page's head metadata, by URL path: the layout reads it (title,
 * description, Open Graph and Twitter tags) and so does the sitemap
 * (@astrojs/sitemap in astro.config.ts). A page that isn't listed here fails
 * `astro check`.
 */

export interface PageMeta {
  /** The <title>, also the Open Graph and Twitter title. */
  title: string;
  /** The meta description, also the Open Graph and Twitter description. */
  description: string;
  /** article:modified_time and the sitemap's lastmod. */
  modified?: `${number}-${number}-${number}T${string}`;
  /** The social sharing image, a 1000 × 667 JPEG in static/assets/images/. */
  ogImage: `/assets/images/${string}.jpg`;
  readingTime: `${number} minute${'' | 's'}`;
}

export const pages = {
  '/': {
    title: "Ukulele group Dublin: free weekly play-along | Ukulele Tuesday",
    description:
      "A free ukulele play-along every Tuesday from 8pm in central Dublin. All levels welcome, no tickets. Bring a ukulele or borrow one of ours.",
    modified: '2026-12-02T00:00:00+00:00',
    ogImage: '/assets/images/Ukulele-Tuesday-Band-playing.jpg',
    readingTime: '2 minutes',
  },
  '/tuesday-session/': {
    title: "Free ukulele group in Dublin, all levels | Ukulele Tuesday",
    description:
      "Join Dublin’s free ukulele group every Tuesday from 8pm. Beginners welcome, 18 and over, borrow a house uke, songs and chords on a big screen.",
    modified: '2026-12-02T00:00:00+00:00',
    ogImage: '/assets/images/Ukulele-Tuesday-jam-crowd.jpg',
    readingTime: '3 minutes',
  },
  '/songbook/': {
    title: "Free ukulele songbooks with chords (PDF) | Ukulele Tuesday",
    description:
      "Download the Ukulele Tuesday songbook: free PDF ukulele songbooks with chords, updated every week, plus editions for theme nights and festivals.",
    modified: '2026-12-02T00:00:00+00:00',
    ogImage: '/assets/images/Ukulele-Tuesday-jam-crowd.jpg',
    readingTime: '1 minute',
  },
  '/book-us/': {
    title: "Ukulele band for events in Ireland | Ukulele Tuesday",
    description:
      "Book Ukulele Tuesday for live ukulele at festivals and events across Ireland: our band, a play-along jam, or a workshop.",
    modified: '2026-12-03T00:00:00+00:00',
    ogImage: '/assets/images/Ukulele-Tuesday-Band-playing.jpg',
    readingTime: '2 minutes',
  },
  '/contact-us/': {
    title: "Contact Ukulele Tuesday",
    description:
      "Book the band or a jam session for your event, ask about the Tuesday session, or anything else. Volunteers reply within a few days.",
    modified: '2026-12-02T00:00:00+00:00',
    ogImage: '/assets/images/Ukulele-Tuesday-Band-playing.jpg',
    readingTime: '1 minute',
  },
  '/whatsapp/': {
    title: "Join the Ukulele Tuesday WhatsApp Community",
    description:
      "Join 100+ members in the Ukulele Tuesday WhatsApp community: chat, hear about sessions and gigs first, buy and sell ukes, join member-run play-alongs.",
    modified: '2026-12-02T00:00:00+00:00',
    ogImage: '/assets/images/Ukulele-Tuesday-jam-crowd.jpg',
    readingTime: '1 minute',
  },
  '/code-of-conduct/': {
    title: "Ukulele Tuesday Code of Conduct",
    description:
      "The code of conduct for participating in any Ukulele Tuesday event or online community space.",
    ogImage: '/assets/images/Ukulele-Tuesday-jam-crowd.jpg',
    readingTime: '2 minutes',
  },
} as const satisfies Record<string, PageMeta>;

export type PagePath = keyof typeof pages;
