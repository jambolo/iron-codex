import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the site works under the GitHub Pages project path
  base: './',
  build: {
    outDir: 'dist/web',
  },
});
