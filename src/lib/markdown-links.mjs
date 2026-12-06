/**
 * Markdown (Sätteri hast) plugin for the imported articles in src/content/.
 *
 * - Links to old addresses go straight to where public/_redirects sends them, and
 *   root-relative links to pages this project hasn't rebuilt yet go to the live site,
 *   so nothing dead-ends (the same rules as href() in src/data/site.ts).
 * - Links to other sites get rel="noopener".
 * - Tables scroll sideways on narrow screens instead of widening the page.
 * - Photos are told how wide the article column is (markdownImageSizes).
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { follow, parseRedirects, tagHref } from './urls.mjs';

const LIVE = 'https://www.baltimoretherapycenter.com';
const root = process.cwd();
const list = (dir, ext) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)) : []);

/** Paths this build serves, from the files that produce them. */
function builtPaths() {
  const paths = new Set(['/', '/blog']);
  for (const p of list('src/pages', '.astro')) if (!p.includes('[') && p !== '404') paths.add(p === 'index' ? '/' : `/${p}`);
  for (const p of list('src/pages/forms', '.astro')) paths.add(`/forms/${p}`);
  for (const p of list('src/data/services', '.json')) paths.add(`/${p}`);
  for (const p of list('src/content/blog', '.md')) {
    paths.add(`/${p}`);
    // Topic pages: one per tag in the post's front matter (tags: ["A", "B"]).
    const tags = readFileSync(join(root, 'src/content/blog', `${p}.md`), 'utf8').match(/^tags: (\[.*\])$/m);
    for (const t of tags ? JSON.parse(tags[1]) : []) paths.add(tagHref(t));
  }
  for (const p of list('src/content/blogposts', '.md')) paths.add(`/blogposts/${p}`);
  for (const p of list('src/content/legal', '.md')) paths.add(`/legal/${p}`);
  return paths;
}

/** Photos: tell the browser how wide the article column is, so phones pick a small file. */
export const markdownImageSizes = {
  name: 'image-sizes',
  image(node, ctx) {
    ctx.setField(node, 'data', { ...(node.data ?? {}), hProperties: { sizes: '(min-width: 50rem) 46rem, calc(100vw - 2.5rem)' } });
  },
};

export default function markdownLinks() {
  let built, redirects;
  return {
    name: 'site-links',
    before() {
      built ??= builtPaths();
      redirects ??= parseRedirects(existsSync(join(root, 'public/_redirects')) ? readFileSync(join(root, 'public/_redirects'), 'utf8') : '');
    },
    element: [
      {
        filter: ['a'],
        visit(node, ctx) {
          const href = node.properties?.href;
          if (typeof href !== 'string') return;
          if (href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/_files/')) {
            const to = follow(redirects, href);
            const path = to.replace(/[?#].*$/s, '').replace(/\/$/, '') || '/';
            if (/^https?:/.test(to)) { ctx.setProperty(node, 'href', to); ctx.setProperty(node, 'rel', ['noopener']); }
            else if (path.startsWith('/_files/') || built.has(path)) { if (to !== href) ctx.setProperty(node, 'href', to); }
            else ctx.setProperty(node, 'href', LIVE + to);
          } else if (/^https?:/.test(href)) {
            ctx.setProperty(node, 'rel', ['noopener']);
          }
        },
      },
      {
        filter: ['table'],
        visit(node, ctx) {
          ctx.wrapNode(node, { type: 'element', tagName: 'div', properties: { className: ['table-scroll'], tabIndex: 0, role: 'region', ariaLabel: 'Table (scrolls sideways)' }, children: [] });
        },
      },
    ],
  };
}
