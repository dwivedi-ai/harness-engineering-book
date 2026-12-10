// Screenshot a built page or one figure, to check layout by eye.
// Usage:
//   node build/shot.mjs <chapter-id> [--fig <figure-anchor>] [--y <pixels|#anchor>] [--dark] [--width 1280] [--full] [--out file.png]
// Examples:
//   node build/shot.mjs the-harness-loop --fig fig-harness-loop
//   node build/shot.mjs index --full
// Writes PNGs to book/.shots/ (git-ignored) unless --out is given.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const id = args[0] || 'index';
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const has = (k) => args.includes(k);
const fig = opt('--fig');
const width = parseInt(opt('--width', '1280'), 10);
const dark = has('--dark');
const full = has('--full');
const scrollY = opt('--y'); // scroll to this many pixels (or '#anchor') before a viewport shot
const outDir = path.join(ROOT, '.shots');
fs.mkdirSync(outDir, { recursive: true });
const out = opt('--out', path.join(outDir, `${id}${fig ? `--${fig}` : ''}${scrollY ? `--y${scrollY.replace('#', '')}` : ''}${dark ? '--dark' : ''}${width !== 1280 ? `--${width}` : ''}.png`));

// If Chromium's system libraries are not installed, point LD_LIBRARY_PATH at a user-space
// copy (see book/README.md, "Screenshots").
const libDir = process.env.BOOK_CHROME_LIBS || '/tmp/chromelibs/root/usr/lib/x86_64-linux-gnu';
const env = { ...process.env };
if (fs.existsSync(libDir)) env.LD_LIBRARY_PATH = [libDir, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
const browser = await chromium.launch({ env });
const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
await page.goto(pathToFileURL(path.join(ROOT, 'site', `${id}.html`)).href);
await page.evaluate(() => document.fonts.ready);
if (fig) {
  const el = await page.$(`#${fig}`);
  if (!el) { console.error(`no element #${fig}`); process.exit(1); }
  // The sticky top bar would cover the top of a figure taller than the viewport.
  await page.addStyleTag({ content: '.topbar, .progress { display: none !important; }' });
  await el.scrollIntoViewIfNeeded();
  await el.screenshot({ path: out });
} else {
  if (scrollY) {
    await page.evaluate((y) => {
      if (y.startsWith('#')) document.querySelector(y).scrollIntoView();
      else window.scrollTo(0, Number(y));
    }, scrollY);
    await page.waitForTimeout(150);
  }
  await page.screenshot({ path: out, fullPage: full });
}
await browser.close();
console.log(out);
