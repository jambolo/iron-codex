# Diablo 4 Reverse Item Lookup

Browser app with Node.js CLI tools.

## Usage

- `pnpm dev` — run the browser app (Vite)
- `pnpm build:web` — build the browser app to `dist/web/`
- `pnpm build` — compile TypeScript to `dist/`
- `pnpm tool:greet [name]` — run a CLI tool (after `pnpm build`)

Static data goes in `public/data/` and is loaded at runtime with `fetch(`${import.meta.env.BASE_URL}data/<file>`)`, keeping it out of the JS bundle.

CI deploys the website to GitHub Pages on pushes to `master`.
