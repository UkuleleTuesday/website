/**
 * The Astro spike's page comparison (#336). For each site, page and device it
 * loads the page twice in one browser context (a first and a repeat visit),
 * records every request with the Resource Timing API, and takes a full-page
 * screenshot the way tests/snapshots.spec.ts does. Then it compares each
 * site's screenshots with the first site's, pixel by pixel.
 *
 *   node docs/spikes/2026-12-03-astro/compare.mjs <out-dir> name=http://localhost:8101 name=http://localhost:8102 ...
 *
 * Set CHROMIUM_PATH to use a browser other than Playwright's own.
 */
import { chromium, devices } from '@playwright/test';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [outDir, ...siteArgs] = process.argv.slice(2);
const sites = siteArgs.map((arg) => {
  const [name, url] = arg.split('=');
  return { name, url };
});
// PAGES=/,/book-us/ to compare other pages.
const PAGES = process.env.PAGES ? process.env.PAGES.split(',') : ['/book-us/', '/songbook/'];
const DEVICES = { desktop: devices['Desktop Chrome'], phone: devices['Pixel 7'] };
const SNAPSHOT_CSS = new URL('../../../tests/utils/snapshot.css', import.meta.url);

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

/** Every resource the page fetched, from the Resource Timing API. */
async function resources(page) {
  return page.evaluate(() =>
    [performance.getEntriesByType('navigation')[0], ...performance.getEntriesByType('resource')].map((e) => ({
      url: e.name,
      type: e.initiatorType,
      transfer: e.transferSize,
      body: e.decodedBodySize,
      blocking: e.renderBlockingStatus,
      // transferSize 0 with a body: served from the browser cache, no request.
      cached: e.transferSize === 0 && e.decodedBodySize > 0,
    })),
  );
}

async function settle(page) {
  await page.evaluate(async () => {
    for (const img of document.querySelectorAll('img[loading="lazy"]')) img.setAttribute('loading', 'eager');
    await Promise.all([...[...document.querySelectorAll('img')].map((img) => img.decode().catch(() => {})), document.fonts.ready]);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.waitForLoadState('networkidle');
}

function summarise(list, origin) {
  const own = list.filter((r) => r.url.startsWith(origin));
  const sum = (rs) => rs.reduce((n, r) => n + r.transfer, 0);
  return {
    requests: list.filter((r) => !r.cached).length,
    ownRequests: own.filter((r) => !r.cached).length,
    thirdPartyRequests: list.filter((r) => !r.cached && !r.url.startsWith(origin)).length,
    cached: list.filter((r) => r.cached).length,
    transferKiB: +(sum(list) / 1024).toFixed(1),
    renderBlocking: list.filter((r) => r.blocking === 'blocking').map((r) => r.url.replace(origin, '')),
    renderBlockingKiB: +(sum(list.filter((r) => r.blocking === 'blocking')) / 1024).toFixed(1),
  };
}

const results = [];
for (const [deviceName, device] of Object.entries(DEVICES)) {
  for (const path of PAGES) {
    for (const site of sites) {
      const context = await browser.newContext({ ...device, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto(site.url + path, { waitUntil: 'networkidle' });
      await settle(page);
      const first = await resources(page);
      const shot = join(outDir, `${site.name}-${deviceName}-${path.replace(/\//g, '') || 'home'}.png`);
      await page.screenshot({ path: shot, fullPage: true, animations: 'disabled', style: await (await import('node:fs/promises')).readFile(SNAPSHOT_CSS, 'utf-8') });
      // The repeat visit: the same context, so the browser cache is warm.
      await page.goto('about:blank');
      await page.goto(site.url + path, { waitUntil: 'networkidle' });
      await settle(page);
      const repeat = await resources(page);
      results.push({
        site: site.name, device: deviceName, path, shot,
        first: summarise(first, site.url), repeat: summarise(repeat, site.url), firstList: first,
      });
      await context.close();
    }
  }
}
await browser.close();

/** Share of pixels that differ (any channel by more than 16), and a diff image. */
async function diff(a, b, out) {
  const [ia, ib] = await Promise.all([a, b].map((f) => sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
  const sameSize = ia.info.width === ib.info.width && ia.info.height === ib.info.height;
  const width = Math.min(ia.info.width, ib.info.width);
  const height = Math.min(ia.info.height, ib.info.height);
  const mask = Buffer.alloc(width * height * 4);
  let changed = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pa = (y * ia.info.width + x) * 4;
      const pb = (y * ib.info.width + x) * 4;
      const o = (y * width + x) * 4;
      const d = Math.max(...[0, 1, 2].map((c) => Math.abs(ia.data[pa + c] - ib.data[pb + c])));
      if (d > 16) {
        changed++;
        mask.set([255, 0, 0, 255], o);
      } else {
        const g = Math.round(ia.data[pa] * 0.1 + 200);
        mask.set([g, g, g, 255], o);
      }
    }
  }
  await sharp(mask, { raw: { width, height, channels: 4 } }).png().toFile(out);
  return { sameSize, sizes: [`${ia.info.width}×${ia.info.height}`, `${ib.info.width}×${ib.info.height}`], changedPct: +((changed / (width * height)) * 100).toFixed(2) };
}

const [baseline, ...others] = sites;
const diffs = [];
for (const r of results.filter((r) => r.site !== baseline.name)) {
  const base = results.find((b) => b.site === baseline.name && b.device === r.device && b.path === r.path);
  const out = r.shot.replace(/\.png$/, `-vs-${baseline.name}.png`);
  diffs.push({ site: r.site, device: r.device, path: r.path, ...(await diff(base.shot, r.shot, out)), diffImage: out });
}

writeFileSync(join(outDir, 'results.json'), JSON.stringify({ results, diffs }, null, 2));
for (const r of results) {
  console.log(`${r.device.padEnd(8)} ${r.path.padEnd(11)} ${r.site.padEnd(8)} first: ${JSON.stringify({ ...r.first, renderBlocking: r.first.renderBlocking.length })}`);
  console.log(`${''.padEnd(29)} repeat: ${JSON.stringify({ ...r.repeat, renderBlocking: r.repeat.renderBlocking.length })}`);
}
for (const d of diffs) console.log(`diff ${d.device} ${d.path} ${d.site} vs ${baseline.name}: ${d.changedPct}% of pixels, sizes ${d.sizes.join(' / ')}`);
void others;
