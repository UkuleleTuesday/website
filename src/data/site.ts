import { ENABLE_ANALYTICS } from 'astro:env/client';
import { ENABLE_CALENDAR } from 'astro:env/server';

/** Social profile URLs, shared by the icons and the Organization sameAs in the JSON-LD. */
export const socialProfiles = {
  instagram: 'https://www.instagram.com/ukuleletuesday/',
  facebook: 'https://www.facebook.com/UkuleleTuesday',
  youtube: 'https://www.youtube.com/c/UkuleleTuesday',
  spotify: 'https://open.spotify.com/artist/1I58ohDDrb0BK55KuVvtjM',
  tripadvisor:
    'https://www.tripadvisor.com/Attraction_Review-g186605-d25399502-Reviews-Ukulele_Tuesday-Dublin_County_Dublin.html',
} as const;

export interface NavLink {
  href: string;
  /** The label in the header bar. */
  label: string;
  /** The label in the phone menu. */
  phoneLabel: string;
}

export const navLinks: NavLink[] = [
  { href: '/tuesday-session/', label: 'Play-Along Session', phoneLabel: 'Play-Along Session' },
  { href: '/songbook/', label: 'Songbook', phoneLabel: 'Songbook' },
  { href: '/book-us/', label: 'Book Us', phoneLabel: 'Book Us' },
  { href: '/support-us', label: 'Support Us', phoneLabel: 'Support Us' },
  { href: '/whatsapp/', label: 'Community', phoneLabel: 'WhatsApp community' },
];

/** Analytics only in production builds (ENABLE_ANALYTICS=true, set by CI for main). */
export const analyticsEnabled = ENABLE_ANALYTICS;

/** The Events Calendar on the home and session pages; ENABLE_CALENDAR=false leaves it out (e.g. without Netlify Dev). */
export const calendarEnabled = ENABLE_CALENDAR;
