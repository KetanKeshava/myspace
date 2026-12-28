import { defineConfig } from 'astro/config';

// Served from https://ketankeshava.github.io/myspace/ by default.
// On GitHub, SITE_URL and BASE_PATH come from the Pages settings, custom domain included.
export default defineConfig({
  site: (process.env.SITE_URL || 'https://ketankeshava.github.io').replace(/^http:/, 'https:'),
  base: process.env.BASE_PATH || '/myspace',
  vite: { build: { chunkSizeWarningLimit: 800 } },
});
