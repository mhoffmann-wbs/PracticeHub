// Renders the app icons in public/icons/ from public/favicon.svg (run once after changing the
// favicon, then commit the PNGs): `node scripts/icons.ts`. Uses Playwright's Chromium.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/favicon.svg', 'utf8');
const BRAND = '#3555d0';

/** `inset`: share of the icon the logo fills; the rest is brand colour (maskable icons need a safe zone). */
const icons: { file: string; size: number; inset?: number }[] = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'icon-maskable-512.png', size: 512, inset: 0.7 },
  { file: 'apple-touch-icon.png', size: 180, inset: 0.84 },
];

mkdirSync('public/icons', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, inset } of icons) {
  const logo = Math.round(size * (inset ?? 1));
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px;background:${inset ? BRAND : 'transparent'}">` +
      svg.replace('<svg ', `<svg width="${logo}" height="${logo}" `) +
      '</body>',
  );
  await page.screenshot({ path: `public/icons/${file}`, omitBackground: !inset });
  console.log(`public/icons/${file}`);
}
await browser.close();
