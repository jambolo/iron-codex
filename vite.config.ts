import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8')) as { version: string };

export default defineConfig({
  // Relative base so the site works under the GitHub Pages project path
  base: './',
  plugins: [
    {
      name: 'ic-version',
      // Replaces %IC_VERSION% in HTML with the package version
      transformIndexHtml: (html) => html.replaceAll('%IC_VERSION%', version),
    },
  ],
  input: {
    main: resolve(import.meta.dirname, 'index.html'),
    brand: resolve(import.meta.dirname, 'docs/branding/index.html'),
  },
  build: {
    outDir: 'dist/web',
  },
});
