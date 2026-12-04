import { readFileSync } from 'fs';
import { test, expect } from '@playwright/test';
import { pages } from '../src/data/pages';
import { getPageFiles } from './utils/pages';

const baseUrl = process.env.BASE_URL || 'https://www.ukuleletuesday.ie';
const expectedPageUrls = getPageFiles()
    .map(pageFile => pageFile === 'index.html'
        ? `${baseUrl}/`
        : `${baseUrl}/${pageFile.replace(/\/index\.html$/, '/')}`)
    .sort();

const locsOf = (body: string) => [...body.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, loc]) => loc);

test('robots.txt advertises the generated sitemap', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.ok()).toBeTruthy();
    await expect(response.text()).resolves.toContain(`Sitemap: ${baseUrl}/sitemap-index.xml`);
});

test('generated sitemap index lists only the page sitemap', async ({ request }) => {
    const response = await request.get('/sitemap-index.xml');
    expect(response.ok()).toBeTruthy();

    const body = await response.text();
    expect(body).not.toContain('xml-stylesheet');
    expect(locsOf(body)).toEqual([`${baseUrl}/sitemap-0.xml`]);
});

test('generated page sitemap lists only live page URLs', async ({ request }) => {
    const response = await request.get('/sitemap-0.xml');
    expect(response.ok()).toBeTruthy();

    const body = await response.text();
    expect(body).not.toContain('xml-stylesheet');
    expect(body).not.toContain('/faq/');
    expect(locsOf(body).sort()).toEqual(expectedPageUrls);

    for (const url of expectedPageUrls) {
        const liveResponse = await request.get(new URL(url).pathname);
        expect(liveResponse.ok(), `${url} should return 200`).toBeTruthy();
    }
});

test('page sitemap dates each page from the page registry', async ({ request }) => {
    const body = await (await request.get('/sitemap-0.xml')).text();
    for (const [path, meta] of Object.entries(pages)) {
        const modified = 'modified' in meta ? meta.modified : undefined;
        const lastmod = modified ? `<lastmod>${new Date(modified).toISOString()}</lastmod>` : '';
        expect(body, path).toContain(`<loc>${baseUrl}${path}</loc>${lastmod}</url>`);
    }
});

test('the old sitemap addresses redirect to the new ones', () => {
    const redirects = readFileSync('dist/_redirects', 'utf-8');
    expect(redirects).toContain('/sitemaps/sitemap.xml /sitemap-index.xml 301');
    expect(redirects).toContain('/sitemaps/sitemap_index.xml /sitemap-index.xml 301');
    expect(redirects).toContain('/sitemaps/page-sitemap.xml /sitemap-0.xml 301');
});
