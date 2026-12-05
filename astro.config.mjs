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
      // Keep thank-you, placeholder and not-yet-migrated pages out of search.
      filter: (page) => !/\/(contact\/thanks|team\/sample-\d+|blog|policies)$/.test(page),
    }),
  ],
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
});
