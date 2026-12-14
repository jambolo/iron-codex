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
  - `src/index.ts` is the package entry point. It re-exports the shared code, `src/db.ts` and `src/query.ts`.
  - `src/db.ts` holds the season database types, shared by `build-db` and the website.
  - `src/query.ts` holds the item-to-build queries, shared by the website and `query`. It has no DOM or Node code.
  - `src/tools/` holds the Node.js CLI entry points.
  - `src/styles/theme.css` holds the brand tokens and component styles.
- `index.html` is the website's home page. `docs/branding/index.html` is the brand guide page.
- `public/` holds static files served as-is. `public/data/` holds the generated season databases (git-ignored).
- `sources/` holds the scraped build data, one folder per source site. See [Season database](#season-database).
- `docs/branding/` holds the brand guide and logo assets. See [docs/branding/README.md](docs/branding/README.md).

## Run the website locally

```sh
pnpm build && pnpm tool:build-db   # once, and after source data changes
pnpm dev
```

The app is at `/` and the brand guide at `/docs/branding/`.

The page loads the newest season, lists its items most used first, and shows every build that uses the selected one, grouped by class and linked to the source guide. The search box matches part of a name, ignoring case, accents and punctuation, and the class and source menus narrow both the item list and the builds. The selected item is kept in the url as `#item=<name>`, so a result can be linked to.

Static data goes in `public/data/` and is loaded at runtime with ``fetch(`${import.meta.env.BASE_URL}data/<file>`)``, which keeps it out of the JS bundle.

## Build

| Command          | Output      | What it does                                            |
| ---------------- | ----------- | ------------------------------------------------------- |
| `pnpm build`     | `dist/`     | Compiles `src/` with `tsc`, for the CLI tools           |
| `pnpm build:web` | `dist/web/` | Builds all season databases, then bundles the website   |
| `pnpm preview`   | n/a         | Serves `dist/web/` locally, to check a production build |

The website is built with a relative base (`./`), so it works from any subpath, such as a GitHub Pages project site. To add a page, list its HTML file under `input` in `vite.config.ts`.

## CLI tools

Build first, then run a tool through its `package.json` script:

```sh
pnpm build
pnpm tool:query "Harlequin Crest"
```

To add a tool, create `src/tools/<name>.ts` and add a `"tool:<name>": "node dist/tools/<name>.js"` script.

### query

The end-user tool. Its usage and options are in [README.md](README.md#query-options).

## Season database

The website loads one JSON database per season. `build-db` generates them from `sources/`.

### Source data

```
sources/
  SCHEMA.md               source record schema
  aliases.json            item name spellings -> canonical name
  <site>/                 e.g. maxroll.gg
    README.md  PROCESS.md
    s<season>/            e.g. s16
      builds.jsonl        one record per build
      items.jsonl         one record per (build, variant, item)
      skipped.txt         optional: builds left out
      source-errors.json  optional: confirmed errors in the site's own data
```

Every record's `source` must equal its folder name.

### Build the databases

```sh
pnpm build
pnpm tool:build-db              # every season found in sources/
pnpm tool:build-db 16           # one season
```

Options: `--sources <dir>` (default `sources`), `--out <dir>` (default `public/data`).

Each run fully rebuilds a season from all its sources. The tool:

- validates every record against the source schema: unknown fields, unknown slots, missing fields, wrong types, unknown class or category, a `source` that doesn't match its folder, items whose url, `build`, `class` or `last_updated` don't match a build, and variants that aren't in the build's `variants` (except `(all variants)`);
- fails if a build variant has the same item twice (see [Duplicate items](#duplicate-items)), or an item is used as more than one item category;
- maps item names through `sources/aliases.json`, then fails if two names differ only in case, accents or punctuation; fix those by adding an alias (`{ "Mjolnic Ryng": "Mjölnic Ryng" }`);
- writes nothing for a season with errors, and exits with code 1.

Output is deterministic: the same sources always produce the same file. A season's file name carries a hash of its content, so it can be cached forever. The tool deletes the season's previous file. A full run also drops seasons that no longer have sources.

### Duplicate items

A build variant can have only one of each unique item, counting its charm form: a build can't have both a `<name>` item and a `<name>` charm. A record in `(all variants)` counts as being in every variant.

1. A duplicate usually means a scraping error, but it can also be an error on the source site.
2. A duplicate is allowed when either record has `role: "alternative"`, since an alternative replaces something else.
3. An error on the source site is kept as is, but flagged. List it in the season's `source-errors.json`, and the tool prints a warning for it instead of failing:

```json
[{ "url": "https://mobalytics.gg/diablo-4/builds/barbarian-bash", "variant": "Unique", "item": "Paingorger's Gauntlets", "note": "the build lists it both as gloves and as a charm" }]
```

To fix a duplicate: check the build page. If the scrape is wrong, correct the records and note it in the source's `README.md`, so the next scrape repeats the fix. If the site is wrong, add a `source-errors.json` entry. The tool warns about entries that no longer match a duplicate.

### Output files

`public/data/seasons.json`: the season list. Fetch it first, without caching.

```json
{ "current": 16, "seasons": [{ "id": 16, "file": "s16.3e2667da.json", "updated": "2026-12-14T00:00:00+00:00" }] }
```

| Field     | Type          | Notes                                        |
| --------- | ------------- | -------------------------------------------- |
| `current` | int           | Highest season id                            |
| `seasons` | SeasonEntry[] | Newest first: `id`, `file` (in `public/data/`), `updated` |

`public/data/s<season>.<hash>.json`: one season (`SeasonDb` in `src/db.ts`). References are indexes into the season's arrays.

| Field     | Type     | Notes                                                        |
| --------- | -------- | ------------------------------------------------------------ |
| `season`  | int      | Season id                                                    |
| `updated` | string   | Newest build `last_updated`                                  |
| `sources` | string[] | Source sites, sorted                                         |
| `builds`  | Build[]  | Sorted by source, class, name, url                           |
| `items`   | Item[]   | Canonical item names, sorted                                 |
| `uses`    | Use[]    | Item-to-build mapping, sorted by build, then variant order  |

**Build**

| Field          | Type     | Notes                                              |
| -------------- | -------- | -------------------------------------------------- |
| `source`       | int      | Index into `sources`                               |
| `name`         | string   | Build name as the site shows it                    |
| `class`        | string   | `barbarian`, `druid`, `necromancer`, `paladin`, `rogue`, `sorcerer`, `spiritborn`, `warlock` |
| `url`          | string   | Build page; unique within a source                 |
| `last_updated` | string   | ISO 8601 UTC; date-only sources use `T00:00:00+00:00` |
| `variants`     | string[] | Variant names, in page order                       |
| `tier`         | string   | Optional (d4guides.gg): S / A / B                  |
| `author`, `author_label` | string | Optional (d4guides.gg)                    |
| `tags`         | string[] | Optional (mobalytics.gg)                           |

**Item**

| Field      | Type   | Notes                                                                                     |
| ---------- | ------ | ----------------------------------------------------------------------------------------- |
| `name`     | string | Canonical name                                                                            |
| `category` | string | `unique`, `set_charm` or `mythic_seal`. Uses as `mythic_unique` or `unique_charm` are of `unique` items. An item used as more than one of these is an error |

**Use**: one item in one build variant.

| Field            | Type     | Notes                                                      |
| ---------------- | -------- | ---------------------------------------------------------- |
| `build`          | int      | Index into `builds`                                        |
| `item`           | int      | Index into `items`                                         |
| `variant`        | string   | One of the build's `variants`, or `(all variants)`         |
| `category`       | string   | As the source gives it, except that a `unique` or `mythic_unique` item in a `Charm` slot is `unique_charm` |
| `slot`           | string   | Normalized slot; see below                                 |
| `stat_priority`  | Stat[]   | Optional; highest priority first                           |
| `aspect`         | string   | Optional (maxroll.gg)                                      |
| `role`           | string   | Optional (icy-veins.com): `primary`, `optional`, `alternative` |
| `piece_count`    | int      | Optional, `set_charm` only                                 |
| `sockets`        | string[] | Optional                                                   |
| `transfigure`    | string[] | Optional                                                   |
| `implicit_stats` | string[] | Optional                                                   |

A build variant has at most one of each item; see [Duplicate items](#duplicate-items).

Mythic is a property a unique item can have, not a separate item: a `mythic_unique` use of Tibault's Will is a Tibault's Will unique with the mythic property. Every unique item can also be made into a unique charm with the same name. So `mythic_unique` and `unique_charm` describe a use, never an item, and a search for a unique item matches all three use categories.

`slot` is one of `Helm`, `Chest Armor`, `Gloves`, `Pants`, `Boots`, `Amulet`, `Ring`, `Charm`, `Seal`, or a weapon slot of the build's class (`WEAPON_SLOTS` in `src/db.ts`):

| Class                                           | Weapon slots                                                                       |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| barbarian                                       | `Bludgeoning Weapon`, `Slashing Weapon`, `Dual-Wield Weapon`                         |
| rogue                                           | `Dual-Wield Weapon`, `Ranged Weapon`                                               |
| druid, necromancer, paladin, sorcerer, warlock  | `Weapon`, `Offhand`                                                                |
| spiritborn                                      | `Weapon`                                                                           |

`normalizeSlot` in `src/tools/season-db.ts` maps each source's slot and `stat_slot` names to these. For barbarian and rogue, a main hand or offhand is `Dual-Wield Weapon`; the two dual-wield slots are interchangeable, as are the two ring slots. A slot it can't map, or a weapon slot the class doesn't have, is an error. The weapon type some sources give (e.g. maxroll's `Dagger`) is dropped.

**Stat**

| Field                                                     | Type   | Notes                               |
| --------------------------------------------------------- | ------ | ----------------------------------- |
| `affix`                                                   | string | Affix text                          |
| `affix_id`, `range`, `tempering`                          | string | Optional                            |
| `tier`                                                    | int    | Optional; 1 = highest               |
| `masterwork`, `tempered`, `greater_affix`, `item_specific` | `true` | Present only when true              |

Optional fields are left out when absent. For their meaning per source, see `sources/SCHEMA.md`.

### Load a season in the browser

Fetch `seasons.json`, then fetch the selected season's `file` and keep loaded seasons in memory. Build `item -> uses` and `build -> uses` maps after loading.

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
pnpm test src/query.test.ts                  # one file
pnpm test src/query.test.ts -t "matches part of a name"   # one test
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
