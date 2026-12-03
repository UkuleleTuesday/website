import * as fs from 'fs';
import * as path from 'path';

/** Astro's page routes: every .astro file under src/pages/ is a page. */
export const pagesDir = path.join(__dirname, '..', '..', 'src', 'pages');

/**
 * Every page as the file Astro builds it to, relative to dist/ ('index.html',
 * 'book-us/index.html', ...). The paths double as URL paths for page.goto()
 * and name the visual regression baselines.
 */
export function getPageFiles(dirPath: string = pagesDir, relativeDir: string = ''): string[] {
    const pageFiles: string[] = [];
    for (const file of fs.readdirSync(dirPath)) {
        if (file.startsWith('_') || file.startsWith('.')) continue;
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            pageFiles.push(...getPageFiles(fullPath, path.join(relativeDir, file)));
        } else if (file.endsWith('.astro')) {
            pageFiles.push(path.join(relativeDir, file.replace(/\.astro$/, '.html')));
        }
    }
    return pageFiles;
}
