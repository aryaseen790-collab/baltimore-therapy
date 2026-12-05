// Usage: npm run build && npm run preview (in another shell), then npm run test:a11y
// Runs axe-core (WCAG 2.2 A/AA rules) on every built page and saves screenshots.
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const pages = ['/', '/couples', '/individuals', '/groups', '/couples-counseling-baltimore', '/team', '/team/sample-1', '/rates', '/contact', '/contact/thanks', '/good-faith-estimate', '/policies', '/blog', '/404'];
const viewports = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } };

await mkdir('screenshots', { recursive: true });
const browser = await chromium.launch();
let failures = 0;
for (const [vpName, viewport] of Object.entries(viewports)) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  for (const path of pages) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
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
}
await browser.close();
console.log(failures ? `\n${failures} issue(s) found` : '\nNo accessibility violations or overflow found');
process.exit(failures ? 1 : 0);
