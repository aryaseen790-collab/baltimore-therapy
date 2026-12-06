// Usage: npm run build && npm run preview (in another shell), then npm run test:a11y
// Runs axe-core (WCAG 2.2 A/AA rules) on every built page and saves screenshots.
// Axe and the screenshots use reduced motion, so scroll-driven reveals are not caught
// mid-fade; a second pass with motion on checks for sideways overflow while scrolling.
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { mkdir, readdir } from 'node:fs/promises';

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const services = (await readdir('src/data/services')).filter((f) => f.endsWith('.json')).map((f) => '/' + f.slice(0, -5));
const pages = ['/', '/couples-counseling-baltimore', '/staff', '/rates-payments', '/contact', '/faq', '/good-faith-estimate', '/404', ...services];
const viewports = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } };

await mkdir('screenshots', { recursive: true });
const browser = await chromium.launch();
let failures = 0;
for (const [vpName, viewport] of Object.entries(viewports)) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const path of pages) {
    await page.goto(base + path, { waitUntil: 'load' });
    // Scroll through so lazy images load before the full-page screenshot.
    await page.evaluate(async () => {
      document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
      for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo(0, 0);
    });
    // Wait for images only: third-party iframes (forms) can keep the network busy.
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflow) { failures++; console.log(`✗ ${vpName} ${path}: horizontal overflow`); }
    const name = path === '/' ? 'home' : path.slice(1).replaceAll('/', '_');
    await page.screenshot({ path: `screenshots/${vpName}-${name}.png`, fullPage: true });
    if (vpName === 'desktop') {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      for (const v of violations) {
        failures++;
        console.log(`✗ ${path}: [${v.impact}] ${v.id}: ${v.help}`);
        for (const n of v.nodes.slice(0, 3)) console.log(`    ${n.target.join(' ')}`);
      }
      if (!violations.length) console.log(`✓ ${path}`);
    }
  }
  await context.close();

  // Motion on: scroll the whole page and check nothing pushes it wider than the screen.
  const moving = await browser.newContext({ viewport, reducedMotion: 'no-preference' });
  const mp = await moving.newPage();
  for (const path of pages) {
    await mp.goto(base + path, { waitUntil: 'load' });
    const wide = await mp.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 30));
        if (document.documentElement.scrollWidth > innerWidth) return true;
      }
      return false;
    });
    if (wide) { failures++; console.log(`✗ ${vpName} ${path}: horizontal overflow while scrolling (motion on)`); }
  }
  await moving.close();
}
await browser.close();
console.log(failures ? `\n${failures} issue(s) found` : '\nNo accessibility violations or overflow found');
process.exit(failures ? 1 : 0);
