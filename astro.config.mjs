// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://baltimoretherapycenter.com',
  // Existing Wix URLs have no trailing slash; keep them identical for SEO.
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      // The 404 page never belongs in the sitemap.
      filter: (page) => !/\/404$/.test(page),
    }),
  ],
  vite: {
    // Both CSS minifiers (esbuild and Lightning CSS) fold animation-timeline into the
    // animation shorthand, which browsers reject, silently turning off every
    // scroll-driven animation. The CSS is small and the host compresses it.
    build: { cssMinify: false },
  },
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
});
