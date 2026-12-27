import { defineConfig } from 'astro/config';

// Served from https://ketankeshava.github.io/myspace/ by default.
// For a custom domain, set SITE_URL and BASE_PATH=/ at build time.
export default defineConfig({
  site: process.env.SITE_URL || 'https://ketankeshava.github.io',
  base: process.env.BASE_PATH || '/myspace',
  vite: { build: { chunkSizeWarningLimit: 800 } },
});
