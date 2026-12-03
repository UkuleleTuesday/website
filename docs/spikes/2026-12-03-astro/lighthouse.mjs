/**
 * Lighthouse for the Astro spike (#336): each page on each site, mobile
 * defaults (simulated throttling, as Lighthouse CI), on a first visit (empty
 * cache) and a repeat visit (the same Chrome, cache warmed by one load
 * first). Prints the median of the runs. Needs lighthouse and chrome-launcher
 * installed where Node can find them.
 *
 *   node docs/spikes/2026-12-03-astro/lighthouse.mjs <runs> name=http://localhost:8101 ...
 */
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const [runs = '3', ...siteArgs] = process.argv.slice(2);
const sites = siteArgs.map((arg) => arg.split('='));
// PAGES=/,/book-us/ to audit other pages.
const PAGES = process.env.PAGES ? process.env.PAGES.split(',') : ['/book-us/', '/songbook/'];
const FLAGS = ['--headless=new', '--no-sandbox'];

async function audit(port, url, disableStorageReset) {
  const result = await lighthouse(url, { port, output: 'json', logLevel: 'error', disableStorageReset });
  const { categories: c, audits: a } = result.lhr;
  return {
    performance: Math.round(c.performance.score * 100),
    accessibility: Math.round(c.accessibility.score * 100),
    bestPractices: Math.round(c['best-practices'].score * 100),
    seo: Math.round(c.seo.score * 100),
    fcp: Math.round(a['first-contentful-paint'].numericValue),
    lcp: Math.round(a['largest-contentful-paint'].numericValue),
    tbt: Math.round(a['total-blocking-time'].numericValue),
    cls: +a['cumulative-layout-shift'].numericValue.toFixed(3),
    speedIndex: Math.round(a['speed-index'].numericValue),
    bytesKiB: Math.round(a['total-byte-weight'].numericValue / 1024),
    requests: a['network-requests'].details.items.length,
  };
}

function median(results) {
  const byPerf = [...results].sort((x, y) => x.lcp - y.lcp);
  return byPerf[Math.floor(byPerf.length / 2)];
}

const rows = [];
for (const path of PAGES) {
  for (const [name, origin] of sites) {
    const url = origin + path;
    const first = [];
    const repeat = [];
    for (let i = 0; i < Number(runs); i++) {
      let chrome = await chromeLauncher.launch({ chromeFlags: FLAGS, chromePath: process.env.CHROME_PATH });
      first.push(await audit(chrome.port, url, false));
      await chrome.kill();
      chrome = await chromeLauncher.launch({ chromeFlags: FLAGS, chromePath: process.env.CHROME_PATH });
      await audit(chrome.port, url, true); // warms the cache
      repeat.push(await audit(chrome.port, url, true));
      await chrome.kill();
    }
    rows.push({ path, site: name, visit: 'first', ...median(first) });
    rows.push({ path, site: name, visit: 'repeat', ...median(repeat) });
    console.error(`done ${name} ${path}`);
  }
}
console.log(JSON.stringify(rows, null, 2));
const cols = Object.keys(rows[0]);
console.log(`| ${cols.join(' | ')} |\n|${cols.map(() => '---').join('|')}|`);
for (const r of rows) console.log(`| ${cols.map((k) => r[k]).join(' | ')} |`);
