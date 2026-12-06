/**
 * Articles imported from the Wix site (scripts/wix-import/convert-articles.mjs).
 * Each is a Markdown file you can edit directly; images sit in src/assets/blog/.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Blog posts, served at the site root (/<slug>) exactly as on Wix. */
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    /** The <title> tag the post had on Wix (often longer and keyword-led). */
    seoTitle: z.string().optional(),
    description: z.string(),
    author: z.string(),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    readTime: z.number().optional(),
    tags: z.array(z.string()).default([]),
    cover: image().optional(),
    coverAlt: z.string().default(''),
    draft: z.boolean().default(false),
  }),
});

/** Guest articles from the old "blogposts" collection (/blogposts/<slug>). */
const blogposts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blogposts' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),
    cover: image().optional(),
  }),
});

/** Terms, consents and policies (/legal/<slug>). */
const legal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.string().optional(),
    effective: z.string().optional(),
  }),
});

export const collections = { blog, blogposts, legal };
