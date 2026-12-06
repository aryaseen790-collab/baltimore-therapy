/** Helpers shared by the blog index, the post template and the cards. */
import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { img, practice, team } from '@/data/site';
import { tagHref, tagSlug } from './urls.mjs';

export type Post = CollectionEntry<'blog'>;

/** Published posts, newest first. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', (p) => !p.data.draft);
  return posts.sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf());
}

export interface Author { name: string; photo: ImageMetadata; href?: string; role?: string }

/** Byline details: clinicians link to their profile on the team page; otherwise the practice. */
export function author(name: string): Author {
  const [first, ...rest] = name.split(' ');
  const last = rest.at(-1);
  const c = team.find((m) => m.name.startsWith(first ?? '') && (!last || m.name.endsWith(last)));
  if (c) return { name, photo: img(c.photo), href: `/staff#${c.first.toLowerCase()}`, role: `${c.credentials}, ${practice.name}` };
  return { name: name || practice.name, photo: img('logo-baltimore.png') };
}

const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
const fmtLong = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
export const shortDate = (d: Date) => fmt.format(d);
export const longDate = (d: Date) => fmtLong.format(d);

/** Posts that share the most topics with this one (newest first on ties). */
export function related(post: Post, all: Post[], n = 3): Post[] {
  const tags = new Set(post.data.tags);
  return all
    .filter((p) => p.id !== post.id)
    .map((p, i) => ({ p, score: p.data.tags.filter((t) => tags.has(t)).length * 1000 - i }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.p);
}

/** Blog index pages: 15 posts each (five rows of three), as on Wix; URLs /blog, /blog/page/2...
 *  Page one also has the newest post above the grid. Topic pages page the same way. */
export const PER_PAGE = 15;
export const pageHref = (n: number, base = '/blog') => (n <= 1 ? base : `${base}/page/${n}`);

export interface Page { posts: Post[]; n: number; pages: number; total: number }
/** Split posts into index pages: page one holds the large lead post plus a full grid. */
export function paginate(posts: Post[]): Page[] {
  const first = PER_PAGE + 1;
  const pages = 1 + Math.ceil(Math.max(0, posts.length - first) / PER_PAGE);
  return Array.from({ length: pages }, (_, i) => {
    const start = i === 0 ? 0 : first + (i - 1) * PER_PAGE;
    return { posts: posts.slice(start, i === 0 ? first : start + PER_PAGE), n: i + 1, pages, total: posts.length };
  });
}

/** Topic (tag) pages at Wix's addresses: "Divorce & Breakup" -> /blog/tags/divorce-breakup. */
export { tagHref, tagSlug };

export interface Topic { name: string; slug: string; href: string; count: number }
/** Every topic in use, most posts first. */
export function topics(posts: Post[]): Topic[] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, slug: tagSlug(name), href: tagHref(name), count }));
}
