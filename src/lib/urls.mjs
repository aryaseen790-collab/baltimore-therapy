/**
 * URL rules shared by the Astro pages (src/data/site.ts, src/lib/blog.ts) and the Markdown
 * link plugin (src/lib/markdown-links.mjs, which runs before Astro's module system), so plain JS.
 */

/**
 * Read a _redirects file (Netlify / Cloudflare Pages format: "from to [status]", # comments).
 * @param {string} text
 * @returns {Map<string, string>}
 */
export function parseRedirects(text) {
  const map = new Map();
  for (const line of text.split('\n')) {
    if (line.trim().startsWith('#')) continue;
    const [from, to] = line.trim().split(/\s+/);
    if (from && to) map.set(from, to);
  }
  return map;
}

/**
 * Where a link ends up once old addresses are redirected: "/our-staff#raffi" -> "/staff#raffi".
 * Keeps the link's own ?query / #hash; follows at most five hops.
 * @param {Map<string, string>} redirects
 * @param {string} href
 * @returns {string}
 */
export function follow(redirects, href) {
  const [, path = href, rest = ''] = href.match(/^([^?#]*)(.*)$/s) ?? [];
  let to = path;
  for (let i = 0; i < 5 && redirects.has(to); i++) to = /** @type {string} */ (redirects.get(to));
  return to === path ? href : to + (/[?#]/.test(to) ? '' : rest);
}

/**
 * Blog topic (tag) pages at Wix's addresses: "Divorce & Breakup" -> "divorce-breakup".
 * @param {string} tag
 */
export const tagSlug = (tag) => tag.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** @param {string} tag */
export const tagHref = (tag) => `/blog/tags/${tagSlug(tag)}`;
