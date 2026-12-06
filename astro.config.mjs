// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import markdownLinks, { markdownImageSizes } from './src/lib/markdown-links.mjs';

export default defineConfig({
  site: 'https://www.baltimoretherapycenter.com',
  // Existing Wix URLs have no trailing slash; keep them identical for SEO.
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      // The 404 page never belongs in the sitemap.
      filter: (page) => !/\/404$/.test(page),
    }),
  ],
  // Imported Markdown (src/content/): links to pages not rebuilt yet, and wide tables.
  markdown: { processor: satteri({ mdastPlugins: [markdownImageSizes], hastPlugins: [markdownLinks] }) },
  vite: {
    // Both CSS minifiers (esbuild and Lightning CSS) fold animation-timeline into the
    // animation shorthand, which browsers reject, silently turning off every
    // scroll-driven animation. The CSS is small and the host compresses it.
    build: { cssMinify: false },
  },
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  // Markdown images (blog posts) get a srcset, so phones don't download 1400px photos.
  // Four sizes per photo are plenty for a 46rem article column (and keep the build small).
  image: { layout: 'constrained', breakpoints: [480, 800, 1100, 1400] },
});
