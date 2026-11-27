// @ts-check
import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import config from './src/config/config.json' with { type: 'json' };

// https://astro.build/config
export default defineConfig({
  site: config.site.base_url,
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      // Utility and error pages are not meant to be indexed.
      filter: (page) => !/\/(utility\/[^/]+|401|404)\/?$/.test(page),
    }),
  ],
  env: {
    schema: {
      STRAPI_URL: envField.string({ context: 'server', access: 'public', optional: true, url: true }),
      STRAPI_API_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      STRAPI_MEDIA_URL: envField.string({ context: 'server', access: 'public', optional: true, url: true }),
    },
  },
});
