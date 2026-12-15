import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://studio.dottape.dev',
  output: 'static',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'never' },
});
