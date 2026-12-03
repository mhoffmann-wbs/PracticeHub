// Renders the tutorials (src/sections/guide/) as PDF files into public/guide/, which the build copies
// into dist/ and the guide index links to. The files aren't committed: the deploy workflow runs this
// before `npm run build`. It starts a Vite dev server without accounts, opens each tutorial's print
// view (#/guide/<audience>/print) in Chromium and prints it in the dark theme.
//
//   node scripts/guidePdf.ts [--site https://owner.github.io/PracticeHub/]
//
// Links to other pages of the same tutorial become links inside the PDF; other links into the app
// point to --site (without it, they become plain text).
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { guidePdfFile, PDF_AUDIENCES, PDF_LANGUAGES } from '../src/sections/guide/pdf.ts';

const { values } = parseArgs({ options: { site: { type: 'string' }, out: { type: 'string', default: 'public' } } });
const site = values.site && (values.site.endsWith('/') ? values.site : `${values.site}/`);
const out = resolve(values.out);

// A site without accounts: the instructors' tutorial needs no sign-in there, and nothing talks to Firebase.
for (const key of Object.keys(process.env)) if (key.startsWith('VITE_')) delete process.env[key];
const emptyEnvDir = mkdtempSync(join(tmpdir(), 'guide-pdf-'));

const server = await createServer({ envDir: emptyEnvDir, logLevel: 'error', server: { port: 0, strictPort: false } });
await server.listen();
const address = server.httpServer?.address();
if (!address || typeof address === 'string') throw new Error('The Vite server has no port');
const origin = `http://localhost:${address.port}/`;

const browser = await chromium.launch();
try {
  for (const lang of PDF_LANGUAGES) {
    const context = await browser.newContext({ locale: lang === 'de' ? 'de-DE' : 'en-US', colorScheme: 'dark', serviceWorkers: 'block' });
    for (const audience of PDF_AUDIENCES) {
      const page = await context.newPage();
      await page.goto(`${origin}#/guide/${audience}/print`);
      await page.waitForSelector(`[data-guide-print="${audience}"]`, { timeout: 60_000 });
      // Every example loaded (they render lazily, behind skeletons), and the fonts.
      await page.waitForFunction("!document.querySelector('[data-guide-print] [data-skeleton]')", undefined, { timeout: 60_000 });
      await page.evaluate('document.fonts.ready');
      await page.evaluate(prepareForPdf, { audience, site });
      const title = await page.title();
      const file = join(out, guidePdfFile(audience, lang));
      mkdirSync(join(file, '..'), { recursive: true });
      await page.pdf({
        path: file,
        format: 'A4',
        printBackground: true,
        // A little smaller than the screen, so examples get the width of a desktop page.
        scale: 0.85,
        margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
        displayHeaderFooter: true,
        headerTemplate: `<div style="width:100%;padding:0 16mm;font:8px Helvetica, Arial, sans-serif;color:#9aa0a6;text-align:right">${escapeHtml(title)}</div>`,
        footerTemplate: '<div style="width:100%;padding:0 16mm;font:8px Helvetica, Arial, sans-serif;color:#9aa0a6;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
        outline: true,
        tagged: true,
      });
      console.log(`${file.slice(process.cwd().length + 1)}`);
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
  rmSync(emptyEnvDir, { recursive: true, force: true });
}

/** The page's document, typed only as far as the functions below use it (scripts have no DOM types). */
interface Element {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}
interface BrowserDocument {
  querySelector(selector: string): Element | null;
  querySelectorAll(selector: string): Iterable<Element>;
  getElementById(id: string): Element | null;
  body: { style: { background: string } };
  documentElement: { style: { background: string } };
}

/**
 * Runs in the page: links to other pages of the tutorial point inside the file, other app links to
 * the site; the page takes the colour Chromium gives the margins (the dark theme's canvas, close to the app's background), so the sheet is one colour.
 */
function prepareForPdf({ audience, site }: { audience: string; site: string | undefined }) {
  const { document } = globalThis as unknown as { document: BrowserDocument };
  for (const a of document.querySelectorAll('[data-guide-print] a[href^="#"]')) {
    const href = a.getAttribute('href')!;
    if (href.startsWith('#page-')) continue;
    const own = new RegExp(`^#/guide/${audience}/([a-z0-9-]+)$`).exec(href);
    if (own && document.getElementById(`page-${own[1]}`)) a.setAttribute('href', `#page-${own[1]}`);
    else if (site) a.setAttribute('href', site + href);
    else a.removeAttribute('href');
  }
  document.documentElement.style.background = 'Canvas';
  document.body.style.background = 'Canvas';
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
