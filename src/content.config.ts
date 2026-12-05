import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const hubSlug = z.enum(['individuals', 'couples', 'families', 'groups', 'professionals']);

const therapists = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/therapists' }),
  schema: z.object({
    name: z.string(),
    credentials: z.string(),
    pronouns: z.string().optional(),
    licence: z.string().optional(),
    licensedIn: z.array(z.string()).default(['MD']),
    rate: z.number().optional(),
    hubs: z.array(hubSlug).min(1),
    specialties: z.array(z.string()).max(6),
    approaches: z.array(z.string()).default([]),
    formats: z.array(z.enum(['In person', 'Online'])).min(1),
    availability: z.array(z.enum(['Daytime', 'Evenings', 'Weekends'])).default([]),
    photo: z.string().optional(),
    order: z.number().default(100),
    /** Placeholder entry; replace with a real profile before launch. */
    sample: z.boolean().default(false),
  }),
});

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    hub: hubSlug,
    /** Existing live URL slug, kept for SEO. */
    slug: z.string(),
    summary: z.string(),
    order: z.number().default(100),
    /** Only services with a built page are linked; the rest migrate in phase 4. */
    page: z
      .object({
        metaTitle: z.string(),
        metaDescription: z.string(),
        h1: z.string(),
        promise: z.string(),
        empathyTitle: z.string(),
        empathy: z.string(),
        familiar: z.array(z.string()).min(3),
        how: z.array(z.object({ title: z.string(), text: z.string() })).length(3),
        whoFor: z.array(z.string()),
        faq: z.array(z.object({ q: z.string(), a: z.string() })),
      })
      .optional(),
  }),
});

export const collections = { therapists, services };
