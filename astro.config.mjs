import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jakubwerner.com',
  output: 'static',
  devToolbar: { enabled: false },
  build: {
    inlineStylesheets: 'auto',
  },
});
