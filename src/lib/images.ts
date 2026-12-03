/**
 * Images for the spike's two image options (#336), chosen at build time:
 *
 * - SPIKE_IMAGES=astro (the default): Astro's image service resizes and
 *   encodes the photos, with content-hashed names under /_astro/.
 * - SPIKE_IMAGES=stable: the WordPress-era URLs under /assets/images/, as
 *   today; optimize-images.mjs must still generate the variants.
 *
 * Either way a page imports its photos, so their sizes come from the files
 * and a missing photo fails `astro check` and the build.
 */
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

export const STABLE_IMAGES = process.env.SPIKE_IMAGES === 'stable';

/**
 * The image's WordPress-era URL without the extension, for the stable option:
 * /_astro/banner-x.HASH.jpg is /assets/images/banner-x.
 */
export function stablePath(meta: ImageMetadata): string {
  const file = meta.src.split('/').pop()!.split('?')[0]!;
  return `/assets/images/${file.replace(/\.[^.]+\.[^.]+$/, '').replace(/\.[^.]+$/, '')}`;
}

/** The page banner's widths, the 1800 w original included. */
export const BANNER_WIDTHS = [480, 768, 1200, 1800];

export interface BannerSources {
  avif: string;
  webp: string;
  /** The largest AVIF, for the preload's href. */
  avifHref: string;
  src: string;
  width: number;
  height: number;
}

/** The srcsets of a page banner, in either image option. */
export async function bannerSources(meta: ImageMetadata): Promise<BannerSources> {
  const { width, height } = meta;
  if (STABLE_IMAGES) {
    const base = stablePath(meta);
    const srcset = (format: string) =>
      BANNER_WIDTHS.map((w) => `${w === 1800 ? base : `${base}-${w}w`}.${format} ${w}w`).join(', ');
    return { avif: srcset('avif'), webp: srcset('webp'), avifHref: `${base}.avif`, src: `${base}.jpg`, width, height };
  }
  const [avif, webp] = await Promise.all(
    (['avif', 'webp'] as const).map((format) => getImage({ src: meta, widths: BANNER_WIDTHS, format })),
  );
  return { avif: avif!.srcSet.attribute, webp: webp!.srcSet.attribute, avifHref: avif!.src, src: meta.src, width, height };
}
