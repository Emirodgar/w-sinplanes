import { defineConfig } from 'astro/config';
import { sitemaps } from './scripts/lib/sitemaps.mjs';

// Idiomas y rutas: src/pages/[...route].astro. El sitemap (solo español y fichas con texto propio) se genera tras el build.

export default defineConfig({
  site: 'https://sinplanes.com',
  trailingSlash: 'ignore',
  integrations: [sitemaps({ site: 'https://sinplanes.com' })],
});
