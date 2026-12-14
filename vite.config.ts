import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the site works under the GitHub Pages project path
  base: './',
  input: {
    main: resolve(import.meta.dirname, 'index.html'),
    brand: resolve(import.meta.dirname, 'docs/branding/index.html'),
  },
  build: {
    outDir: 'dist/web',
  },
});
