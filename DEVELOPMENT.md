# Development

## Prerequisites

- Node.js LTS
- pnpm. The version is pinned in `package.json` (`packageManager` and `devEngines`), and pnpm downloads it if needed.

```sh
pnpm install
```

## Project layout

- `src/` holds the TypeScript source. Both builds use it.
  - `src/main.ts` is the browser entry point, bundled by Vite.
  - `src/index.ts` holds code shared by the browser app and the CLI tools.
  - `src/tools/` holds the Node.js CLI entry points.
  - `src/styles/theme.css` holds the brand tokens and component styles.
- `index.html` is the website's home page. `docs/branding/index.html` is the brand guide page.
- `public/` holds static files served as-is. Put runtime data in `public/data/`.
- `docs/branding/` holds the brand guide and logo assets. See [docs/branding/README.md](docs/branding/README.md).

## Run the website locally

```sh
pnpm dev
```

The app is at `/` and the brand guide at `/docs/branding/`.

Static data goes in `public/data/` and is loaded at runtime with ``fetch(`${import.meta.env.BASE_URL}data/<file>`)``, which keeps it out of the JS bundle.

## Build

| Command          | Output      | What it does                                            |
| ---------------- | ----------- | ------------------------------------------------------- |
| `pnpm build`     | `dist/`     | Compiles `src/` with `tsc`, for the CLI tools           |
| `pnpm build:web` | `dist/web/` | Bundles the website with Vite                           |
| `pnpm preview`   | n/a         | Serves `dist/web/` locally, to check a production build |

The website is built with a relative base (`./`), so it works from any subpath, such as a GitHub Pages project site. To add a page, list its HTML file under `input` in `vite.config.ts`.

## CLI tools

Build first, then run a tool through its `package.json` script:

```sh
pnpm build
pnpm tool:greet [name]
```

To add a tool, create `src/tools/<name>.ts` and add a `"tool:<name>": "node dist/tools/<name>.js"` script.

## Lint and format

```sh
pnpm lint           # ESLint
pnpm format         # Prettier: rewrite files
pnpm format:check   # Prettier: check only (CI runs this on PRs)
```

Prettier skips Markdown and YAML files (see `.prettierignore`).

## Test

```sh
pnpm test                                    # all tests
pnpm test src/index.test.ts                  # one file
pnpm test src/index.test.ts -t "greets by name"   # one test
pnpm coverage                                # lcov report in coverage/
```

Tests are Vitest files named `*.test.ts`, placed next to the code they test.

## Branches

The project uses a git-flow layout:

- `develop`: integration branch
- `release/**`: release preparation
- `master`: released code. Pushes to it deploy the website.

## CI

Workflow `.github/workflows/ci.yml`:

| Job                      | Runs on                               | Steps                                              |
| ------------------------ | ------------------------------------- | -------------------------------------------------- |
| Build & Test             | pushes to the branches above, and PRs | `pnpm build` and `pnpm test` on Ubuntu and Windows |
| Lint & format            | PRs                                   | `pnpm lint` and `pnpm format:check`                |
| Build and deploy website | pushes to `master`                    | `pnpm build:web`, then deploy to GitHub Pages      |
| Coverage                 | pushes to `develop`                   | `pnpm coverage`, then upload to Codecov            |

## Deploy the website

Deploys are automatic: when Build & Test passes on a push to `master`, CI builds `dist/web/` and publishes it to GitHub Pages.

One-time setup:

- In **Settings → Pages**, set **Source** to **GitHub Actions**.
- For coverage, add a `CODECOV_TOKEN` repository secret.

To check a deploy locally, run `pnpm build:web` and then `pnpm preview`.

## Release

1. Bump `version` in `package.json`.
2. Merge to `master`.

Workflow `.github/workflows/cd.yml` then runs, because `package.json` changed on `master`. It builds and tests, creates tag `v<version>` if that tag doesn't exist yet, and merges `master` back into `develop`.
