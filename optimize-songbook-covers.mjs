/**
 * Songbook cover optimisation (#289)
 *
 * The songbook-generator publishes each cover as a 1242 x 1755 PNG of about
 * 350 kB, and /songbook/ shows it 96 px wide (128 px for the current
 * songbook). build.py downloads the listed covers to .cache/songbook-covers/
 * and writes covers.json there (songbooks.download_covers); this script
 * resizes each one to the widths listed in it, as AVIF and WebP, into
 * public/assets/songbook-covers/<edition>/, the files the page's srcset names.
 *
 * Run it after the build:
 *   node optimize-songbook-covers.mjs
 *
 * Unlike optimize-images.mjs, CI runs it on every build without a cache: the
 * covers change with every publish, and there are only a dozen or so.
 * Without a manifest (no songbooks in this build) it does nothing.
 */

import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, statSync } from 'fs';
import { dirname, join } from 'path';

const MANIFEST = '.cache/songbook-covers/covers.json';

// The same qualities as optimize-images.mjs.
const WEBP_QUALITY = 85;
const AVIF_QUALITY = 60;

if (!existsSync(MANIFEST)) {
  console.log(`No ${MANIFEST}: no songbook covers to optimise.`);
  process.exit(0);
}

const { output_dir: outputDir, widths, covers } = JSON.parse(readFileSync(MANIFEST, 'utf-8'));

// Covers in parallel: one cover's sizes in turn keeps the log in order.
const results = await Promise.all(
  covers.map(async ({ source, name }) => {
    const base = join(outputDir, name);
    mkdirSync(dirname(base), { recursive: true });
    for (const width of widths) {
      await sharp(source).resize(width).avif({ quality: AVIF_QUALITY }).toFile(`${base}-${width}w.avif`);
      await sharp(source).resize(width).webp({ quality: WEBP_QUALITY }).toFile(`${base}-${width}w.webp`);
    }
    // What a 2x phone fetches for an ordinary card.
    return { name, sourceKiB: statSync(source).size / 1024, servedKiB: statSync(`${base}-${widths[2]}w.avif`).size / 1024 };
  })
);

let totalSource = 0;
let totalServed = 0;
for (const { name, sourceKiB, servedKiB } of results) {
  totalSource += sourceKiB;
  totalServed += servedKiB;
  console.log(`${name.padEnd(70)} ${sourceKiB.toFixed(1).padStart(7)} KiB → ${servedKiB.toFixed(1).padStart(5)} KiB (${widths[2]}w AVIF)`);
}
console.log(
  `\n${covers.length} covers: ${totalSource.toFixed(0)} KiB of PNG → ${totalServed.toFixed(0)} KiB of ${widths[2]}w AVIF, in ${outputDir}/`
);
