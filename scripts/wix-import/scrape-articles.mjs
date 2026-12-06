// Usage: node scripts/wix-import/scrape-articles.mjs <kind> /path-a /path-b ...
//   kind = blog (Wix Blog posts) | page (Wix dynamic pages: /legal/*, /blogposts/*)
// Saves .wix-dump/articles/<slug>.json: metadata plus the body as clean, semantic HTML.
import { chromium } from 'playwright';
import { mkdir, writeFile, access } from 'node:fs/promises';

const [, , kind, ...paths] = process.argv;
const OUT = '.wix-dump/articles/';
await mkdir(OUT, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });

for (const path of paths) {
  const file = OUT + path.slice(1).replaceAll('/', '_') + '.json';
  if (process.env.SKIP_EXISTING && (await access(file).then(() => true, () => false))) continue;
  try {
    await p.goto('https://www.baltimoretherapycenter.com' + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (kind === 'blog') await p.waitForSelector('[data-hook="post-description"]', { timeout: 30000 });
    else await p.waitForTimeout(3000);
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } });
    await p.waitForTimeout(800);
    const data = await p.evaluate((kind) => {
      const KEEP = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'A', 'STRONG', 'B', 'EM', 'I', 'BLOCKQUOTE', 'FIGURE', 'FIGCAPTION', 'IMG', 'IFRAME', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'BR', 'HR', 'SUP', 'SUB', 'CODE', 'PRE']);
      const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      // Rebuild the node as plain semantic HTML; Wix's spans become <strong>/<em> by computed style.
      const walk = (n, inBold = false, inItalic = false) => {
        if (n.nodeType === 3) return esc(n.textContent.replace(/​/g, ''));
        if (n.nodeType !== 1) return '';
        const el = n;
        if (el.matches('[aria-hidden="true"], button, svg, style, script, noscript, [data-hook="image-expand-button"]')) return '';
        const tag = el.tagName;
        if (tag === 'IMG') {
          const src = el.currentSrc || el.src || el.getAttribute('data-src') || '';
          if (!/wixstatic|wixmp/.test(src)) return '';
          const r = el.getBoundingClientRect();
          return `<img src="${src}" alt="${esc(el.alt || '')}" data-w="${Math.round(r.width)}" data-h="${Math.round(r.height)}">`;
        }
        if (tag === 'IFRAME') return el.src ? `<iframe src="${el.src}"></iframe>` : '';
        if (tag === 'WOW-IMAGE' || tag === 'WIX-IMAGE') { const i = el.querySelector('img'); return i ? walk(i) : ''; }
        const cs = getComputedStyle(el);
        const bold = !inBold && parseInt(cs.fontWeight, 10) >= 600 && !/^H\d$/.test(tag) && !el.closest('h1,h2,h3,h4,h5,h6');
        const italic = !inItalic && cs.fontStyle === 'italic';
        let inner = [...el.childNodes].map((c) => walk(c, inBold || bold || tag === 'STRONG' || tag === 'B', inItalic || italic || tag === 'EM' || tag === 'I')).join('');
        if (KEEP.has(tag)) {
          if (tag === 'B') return `<strong>${inner}</strong>`;
          if (tag === 'I') return `<em>${inner}</em>`;
          if (tag === 'A') { const h = el.getAttribute('href'); return h ? `<a href="${esc(h)}">${inner}</a>` : inner; }
          if (tag === 'BR' || tag === 'HR') return `<${tag.toLowerCase()}>`;
          return `<${tag.toLowerCase()}>${inner}</${tag.toLowerCase()}>`;
        }
        if (bold && inner.trim()) inner = `<strong>${inner}</strong>`;
        if (italic && inner.trim()) inner = `<em>${inner}</em>`;
        // Wix wraps blocks in divs; keep block boundaries for images and other blocks
        return inner;
      };
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent); } catch { return null; } }).find((j) => j && j['@type'] === 'BlogPosting');
      const meta = (n) => document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.content ?? null;
      let body, title, hero = null, extra = {};
      if (kind === 'blog') {
        const root = document.querySelector('[data-hook="post-description"]');
        body = walk(root);
        title = document.querySelector('[data-hook="post-title"]')?.innerText.trim();
        hero = document.querySelector('[data-hook="post-hero-image"] img')?.currentSrc ?? null;
        extra = {
          author: document.querySelector('[data-hook="user-name"]')?.innerText.trim() ?? ld?.author?.name ?? null,
          readTime: document.querySelector('[data-hook="time-to-read"]')?.innerText.trim() ?? null,
          tags: [...document.querySelectorAll('[data-hook="tag"], [data-hook*="tag-"] a')].map((t) => t.innerText.trim()).filter(Boolean),
        };
      } else {
        // Dynamic pages: the page's leaf Wix components in order (title text, image, rich content),
        // minus the "< Back" / Previous / Next buttons and the title's repeats.
        const root = document.querySelector('#PAGES_CONTAINER') || document.body;
        title = root.querySelector('h1')?.innerText.trim();
        const leaves = [...root.querySelectorAll('[id^="comp-"]')]
          .filter((e) => !e.querySelector('[id^="comp-"]') && e.getBoundingClientRect().width > 60)
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        const parts = [];
        for (const el of leaves) {
          const text = el.innerText.trim();
          if (/^(<\s*Back|Back|Previous|Next)$/i.test(text)) continue;
          if (text && text === title) continue;
          if (!text && !el.querySelector('img')) continue;
          parts.push(walk(el));
        }
        body = parts.join('\n');
        extra = { image: root.querySelector('.wixui-image img')?.currentSrc ?? null };
      }
      return {
        url: location.pathname, title, docTitle: document.title, description: meta('description') ?? ld?.description ?? null,
        ogImage: meta('og:image'), datePublished: ld?.datePublished ?? null, dateModified: ld?.dateModified ?? null,
        hero, body, ...extra,
      };
    }, kind);
    await writeFile(file, JSON.stringify(data, null, 1));
    console.log('ok', path, (data.body || '').length);
  } catch (e) {
    console.log('FAIL', path, e.message.slice(0, 120));
  }
  await p.waitForTimeout(700);
}
await b.close();
