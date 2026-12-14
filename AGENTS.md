# AGENTS.md

This file provides guidance to AI coding agents (Claude Code and others) working in this repository.

- [README.md](README.md): what the project is
- [DEVELOPMENT.md](DEVELOPMENT.md): layout, commands (build, lint, format, test), CI, deploy, and release
- [docs/branding/README.md](docs/branding/README.md): brand guide, design tokens, and trademark rules

## Agent notes

- Run commands with `pnpm`. `npx` run from the repo root fails with `EBADDEVENGINES`. Run one-off `npx` tools from outside the repo instead.
- `tsc` uses `module: nodenext`, so relative imports in `.ts` files need a `.js` extension.
- `src/` is compiled twice: by `tsc` for Node and by Vite for the browser. Keep DOM code out of `src/index.ts` and `src/tools/`, and keep Node APIs out of `src/main.ts`.
- Style with the `--ic-*` tokens and `.ic-*` classes from `src/styles/theme.css`, never with literal colors or font names.
- `public/favicon.svg` is a copy of `docs/branding/mark.svg`. Update both together.
- The look is inspired by Diablo IV, but every asset must be original. Follow the Legal section of the brand guide strictly. Never add Blizzard logos, fonts, textures, screenshots, icons or art.
- The item-to-build queries live in `src/query.ts`, shared by the browser app (`src/main.ts`) and the `query` CLI tool. Keep them free of DOM and Node APIs.
