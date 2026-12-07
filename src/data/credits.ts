/**
 * People whose photos or footage the site uses, credited in every page's
 * footer as "Media credits: …". Add an entry when the site uses someone's
 * work, credited the way they asked.
 */
export interface MediaCredit {
  /** How they asked to be credited, e.g. their handle. */
  name: string;
  /** A link to their profile, if they want one. */
  href?: string;
}

export const mediaCredits: MediaCredit[] = [
  // Abby Dank: footage in the homepage hero video.
  { name: '@abbydankmusic' },
];
