/**
 * Page banner images. Astro's image service resizes and encodes them, with
 * content-hashed names under /_astro/ (cached for a year, see netlify.toml).
 * A page imports its banner, so its size comes from the file and a missing
 * file fails `astro check` and the build.
 */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

/** The page banner's widths, the 1800 w original included. */
export const BANNER_WIDTHS = [480, 768, 1200, 1800];

/**
 * Encoder quality, per format. Set on each image rather than in the image
 * service's config so that it is part of the file name's hash: Astro's image
 * cache ignores the service config, so a change there would ship new bytes
 * under old, year-cached names.
 */
export const QUALITY = { avif: 60, webp: 85, jpg: 80, png: 100 } as const;

export interface BannerSources {
  avif: string;
  webp: string;
  /** The largest AVIF, for the preload's href. */
  avifHref: string;
  src: string;
  width: number;
  height: number;
}

/** The srcsets of a page banner. */
export async function bannerSources(meta: ImageMetadata): Promise<BannerSources> {
  const [avif, webp] = await Promise.all(
    (['avif', 'webp'] as const).map((format) =>
      getImage({ src: meta, widths: BANNER_WIDTHS, format, quality: QUALITY[format] }),
    ),
  );
  return {
    avif: avif!.srcSet.attribute,
    webp: webp!.srcSet.attribute,
    avifHref: avif!.src,
    src: meta.src,
    width: meta.width,
    height: meta.height,
  };
}

/** A JPEG crop of the page's banner for link previews (not the on-page picture). */
export function sharingImage(meta: ImageMetadata) {
  return getImage({ src: meta, width: 1200, height: 630, fit: 'cover', format: 'jpg', quality: QUALITY.jpg });
}
