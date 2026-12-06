// Turns the scraped articles (.wix-dump/articles/*.json, from scrape-articles.mjs) into Markdown:
//   blog posts       -> src/content/blog/<slug>.md       (served at /<slug>, as on Wix)
//   /blogposts/*     -> src/content/blogposts/<slug>.md  (served at /blogposts/<slug>)
//   /legal/*         -> src/content/legal/<slug>.md      (served at /legal/<slug>)
// Images are downloaded once into src/assets/blog/ (max 1400px, WebP) and PDFs on the
// old domain (/_files/ugd/*.pdf) into public/_files/ugd/, so those URLs keep working.
// Usage: node scripts/wix-import/convert-articles.mjs [--no-download]
import { readdir, readFile, writeFile, mkdir, access } from 'node:fs/promises';
import sharp from 'sharp';
import TurndownService from 'turndown';
import { tables } from 'turndown-plugin-gfm';

const SRC = '.wix-dump/articles/';
const IMG_DIR = 'src/assets/blog/';
const PDF_DIR = 'public/_files/ugd/';
const download = !process.argv.includes('--no-download');
const exists = (f) => access(f).then(() => true, () => false);
await Promise.all(['src/content/blog', 'src/content/blogposts', 'src/content/legal', IMG_DIR, PDF_DIR].map((d) => mkdir(d, { recursive: true })));

const OLD = /^https?:\/\/(?:www\.)?baltimoretherapycenter\.com/i;
const JOTFORM = /form\.jotform\.com\/220646023038043/;
const redirects = [];
const stats = { images: 0, pdfs: 0, failed: [] };

/** Wix media id (e.g. 85e7be_abc~mv2.png) from any static.wixstatic.com URL. */
const mediaId = (src) => src.match(/\/media\/([^/]+)/)?.[1];

async function saveImage(src) {
  const id = mediaId(src);
  if (!id) return null;
  const file = id.replace(/~mv2/, '').replace(/\.[a-z0-9]+$/i, '') + '.webp';
  if (!(await exists(IMG_DIR + file))) {
    if (!download) return file;
    const url = `https://static.wixstatic.com/media/${id}/v1/fit/w_1400,h_1400,q_90/${id}`;
    const res = await fetch(url);
    if (!res.ok) { stats.failed.push(url); return null; }
    await sharp(Buffer.from(await res.arrayBuffer())).rotate()
      .resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 }).toFile(IMG_DIR + file);
    stats.images++;
  }
  return file;
}

async function savePdf(path) {
  const name = path.split('/').pop();
  if (download && !(await exists(PDF_DIR + name))) {
    const res = await fetch('https://www.baltimoretherapycenter.com' + path);
    if (!res.ok) { stats.failed.push(path); return; }
    await writeFile(PDF_DIR + name, Buffer.from(await res.arrayBuffer()));
    stats.pdfs++;
  }
}

// The practice's first Wix address, still linked from older posts: /post/<slug> or /<slug>.
const WIXSITE = /^https?:\/\/raffisites\.wixsite\.com\/the-baltimore-therap\/(?:post\/)?([^/?#]+)\/?$/i;
const POSTS = new Set((await readdir(SRC)).filter((f) => f.endsWith('.json') && !/^(legal|blogposts|forms)_/.test(f)).map((f) => f.slice(0, -5)));

/** Old-site links become root-relative (the build points pages that aren't rebuilt yet back to the live site). */
async function localHref(h) {
  const old = h.match(WIXSITE);
  if (old && (POSTS.has(old[1]) || old[1] === 'contact')) return `/${old[1]}`;
  if (!OLD.test(h)) return h;
  let path = h.replace(OLD, '').replace(/\/$/, '') || '/';
  // Wix's older blog address for a post that now lives at the root.
  if (/^\/post\/[^/]+$/.test(path) && POSTS.has(path.slice(6))) path = path.slice(5);
  if (/^\/_files\/ugd\/[^/?#]+\.pdf/i.test(path)) { path = path.replace(/[?#].*$/, ''); await savePdf(path); }
  // Wix appends ?currenturl=<page> to links to the contact form; the form doesn't need it.
  return path.replace(/^(\/contact)\?currenturl=.*$/, '$1');
}

const slugify = (s) => decodeURIComponent(s).toLowerCase().replace(/[’'?:,!]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const strip = (h) => decode(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const yaml = (v) => JSON.stringify(v);

/** Wix's rich-text HTML, tidied before it becomes Markdown. */
async function clean(html) {
  let h = html.replace(/ /g, ' ');
  // Links and images first (async: they may download files).
  const links = [...h.matchAll(/<a href="([^"]*)">/g)];
  for (const [m, url] of links) h = h.replace(m, `<a href="${await localHref(decode(url))}">`);
  const imgs = [...h.matchAll(/<img src="([^"]*)" alt="([^"]*)"[^>]*>/g)];
  for (const [m, src, alt] of imgs) {
    const f = await saveImage(src);
    h = h.replace(m, f ? `<img src="../../assets/blog/${f}" alt="${alt}">` : '');
  }
  // Embeds: the practice's contact form becomes a consultation call-out; YouTube goes privacy-enhanced.
  h = h.replace(/<iframe src="([^"]*)"><\/iframe>/g, (_, src) => {
    if (JOTFORM.test(src)) return '<div data-embed="consult"></div>';
    const yt = src.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
    if (yt) return `<div data-embed="youtube" data-id="${yt[1]}"></div>`;
    return `<div data-embed="iframe" data-src="${src}"></div>`;
  });
  h = h
    .replace(/<a href="\/blog\/hashtags\/[^"]*">([\s\S]*?)<\/a>/g, '$1')     // Wix auto-linked "#1" as a hashtag
    .replace(/<a href="\/+wp-content\/[^"]*">([\s\S]*?)<\/a>/g, '$1')         // full-size images from the old WordPress site (gone)
    .replace(/<a href="[^"]*">(?:\s|<\/?(?:strong|em)>)*<\/a>/g, ' ')            // empty links
    .replace(/<figure>\s*(<div data-embed[^>]*><\/div>)\s*<\/figure>/g, '$1')  // an embed alone in a figure
    .replace(/<(h[1-6])>\s*(?:<br>\s*)*<\/\1>/g, '')                    // empty headings
    .replace(/<h1>/g, '<h2>').replace(/<\/h1>/g, '</h2>')                // one h1 per page
    .replace(/<(h[2-6])>([\s\S]*?)<\/\1>/g, (_, t, inner) => `<${t}>${inner.replace(/<\/?strong>/g, '')}</${t}>`)
    .replace(/<(h[56])>([\s\S]*?)<\/\1>/g, '<p>$2</p>')                // Wix's tiny "learn more" lines
    .replace(/<li><p>([\s\S]*?)<\/p><\/li>/g, '<li>$1</li>')
    .replace(/<(td|th)>\s*<p>([\s\S]*?)<\/p>\s*<\/\1>/g, '<$1>$2</$1>')
    .replace(/<br>\s*<\/(p|li|h[2-6])>/g, '</$1>').replace(/<(p|li|h[2-6])>\s*<br>/g, '<$1>')
    .replace(/(<\/(?:p|figure|h[2-6]|ul|ol|blockquote|table|div)>)\s*(?:<br>\s*)+/g, '$1')
    .replace(/^(?:\s*<br>)+/, '').replace(/(?:<br>\s*)+$/, '')
    .replace(/<(strong|em)>(\s*)<\/\1>/g, '$2')
    .replace(/<p>\s*<\/p>/g, '');
  // Tables: the first row is always the header row on these pages.
  h = h.replace(/<table><tbody><tr>([\s\S]*?)<\/tr>/g, (_, row) => `<table><thead><tr>${row.replace(/<td>/g, '<th>').replace(/<\/td>/g, '</th>').replace(/<\/?strong>/g, '')}</tr></thead><tbody>`);
  return h;
}

/** Final HTML for an embed placeholder (raw HTML is valid Markdown). */
function embedHtml(node) {
  const kind = node.getAttribute('data-embed');
  if (kind === 'consult') {
    return '<aside class="post-cta">\n<p class="post-cta-title">Schedule a free consultation with an expert therapist in Baltimore today!</p>\n<a class="btn" href="/contact">Connect with a specialist</a>\n</aside>';
  }
  if (kind === 'youtube') {
    return `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${node.getAttribute('data-id')}" title="Video from the Baltimore Therapy Center" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  }
  // A Wix-hosted HTML widget (kept as it was; it still loads from Wix's file server).
  return `<iframe class="embed" src="${node.getAttribute('data-src')}" title="Embedded content from the Baltimore Therapy Center" loading="lazy"></iframe>`;
}

const td = new TurndownService({
  headingStyle: 'atx', bulletListMarker: '-', emDelimiter: '*', codeBlockStyle: 'fenced',
  // Embed placeholders are empty, and Turndown drops empty elements unless told otherwise.
  blankReplacement: (_, node) => (node.getAttribute?.('data-embed') ? '\n\n' + embedHtml(node) + '\n\n' : node.isBlock ? '\n\n' : ''),
});
td.use(tables);
td.addRule('figure', {
  filter: 'figure',
  replacement: (content) => '\n\n' + content.trim().replace(/\n{2,}/g, '\n') + '\n\n',
});
td.addRule('figcaption', { filter: 'figcaption', replacement: (c) => `\n${c.trim()}\n` });
const md = (html) => td.turndown(html).replace(/\n{3,}/g, '\n\n').trim() + '\n';

const files = (await readdir(SRC)).filter((f) => f.endsWith('.json'));
let n = 0;
for (const f of files) {
  const d = JSON.parse(await readFile(SRC + f, 'utf8'));
  const url = d.url;
  let body = await clean(d.body || '');
  const firstText = strip(body.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? '');
  const summary = (t) => (t.length > 158 ? t.slice(0, 155).replace(/\s+\S*$/, '') + '…' : t);

  if (url.startsWith('/legal/')) {
    const slug = url.slice('/legal/'.length);
    const text = strip(body);
    const updated = text.match(/Last updated:?\s*([A-Z][a-z]+ \d{1,2},? \d{4})/)?.[1] ?? null;
    const effective = text.match(/Effective Date:?\s*([A-Z][a-z]+ \d{1,2},? \d{4})/)?.[1] ?? null;
    // Those dates move into the page header.
    body = body.replace(/<p>(?:<strong>)?\s*(?:Last updated|Effective Date):?[\s\S]*?<\/p>/gi, '');
    const after = strip(body.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? '');
    const fm = ['---', `title: ${yaml(d.title)}`, `description: ${yaml(summary(after || d.title))}`];
    if (updated) fm.push(`updated: ${yaml(updated)}`);
    if (effective) fm.push(`effective: ${yaml(effective)}`);
    fm.push('---', '');
    await writeFile(`src/content/legal/${slug}.md`, fm.join('\n') + md(body));
  } else if (url.startsWith('/blogposts/')) {
    const raw = url.slice('/blogposts/'.length);
    const slug = slugify(raw);
    if (slug !== raw) redirects.push([url, `/blogposts/${slug}`]);
    const cover = d.image ? await saveImage(d.image) : null;
    const fm = ['---', `title: ${yaml(d.title)}`, `description: ${yaml(d.description || summary(firstText))}`];
    if (cover) fm.push(`cover: ${yaml('../../assets/blog/' + cover)}`);
    fm.push('---', '');
    await writeFile(`src/content/blogposts/${slug}.md`, fm.join('\n') + md(body));
  } else if (url.startsWith('/forms/')) {
    continue; // A single Google Form link: built by hand (src/pages/forms/dss-referral.astro).
  } else {
    const slug = url.slice(1);
    const cover = d.ogImage ? await saveImage(d.ogImage) : null;
    const coverAlt = (d.body.match(new RegExp(`${(mediaId(d.ogImage || '') || '§').replace(/[.~]/g, '\\$&')}[^"]*" alt="([^"]*)"`)) || [])[1] ?? '';
    const fm = [
      '---',
      `title: ${yaml(d.title)}`,
      `seoTitle: ${yaml(d.docTitle.replace(/\s*\|\s*(The )?Baltimore Therapy Center\s*$/i, ''))}`,
      `description: ${yaml(d.description || summary(firstText))}`,
      `author: ${yaml(d.author || 'Baltimore Therapy Center')}`,
      `published: ${d.datePublished}`,
      `updated: ${d.dateModified || d.datePublished}`,
    ];
    const mins = parseInt(d.readTime, 10);
    if (mins) fm.push(`readTime: ${mins}`);
    if (d.tags?.length) fm.push(`tags: ${yaml([...new Set(d.tags)])}`);
    if (cover) fm.push(`cover: ${yaml('../../assets/blog/' + cover)}`, `coverAlt: ${yaml(coverAlt)}`);
    fm.push('---', '');
    await writeFile(`src/content/blog/${slug}.md`, fm.join('\n') + md(body));
  }
  n++;
}
if (redirects.length) {
  // public/_redirects (Netlify / Cloudflare Pages format) holds every redirect; only the
  // guest-article block between its two marker lines is rewritten here.
  const file = 'public/_redirects';
  const start = '# --- Guest articles whose Wix addresses held ? : or ’ (written by scripts/wix-import/convert-articles.mjs) ---';
  const end = '# --- end of guest articles ---';
  const block = [start, ...redirects.map(([a, b]) => `${a} ${b} 301`), end].join('\n');
  const old = await readFile(file, 'utf8').catch(() => '');
  const i = old.indexOf(start), j = old.indexOf(end);
  await writeFile(file, i >= 0 && j > i ? old.slice(0, i) + block + old.slice(j + end.length) : `${old.trimEnd()}\n\n${block}\n`);
}
console.log(`${n} articles, ${stats.images} images, ${stats.pdfs} PDFs downloaded`, stats.failed.length ? stats.failed : '');
