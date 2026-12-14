# Retrieval process: d4builds.gg

Data schema: see ..\SCHEMA.md (shared by all sources).

Retrieved 2026-12-13/14 with Claude in Chrome. The site is a Gatsby single-page app; build data is loaded at runtime (it is not in the static HTML or `page-data` JSON), so the rendered pages were read.

## 1. Build list

- Meta Builds home page https://d4builds.gg/ (Season 16 selected, "Endgame" tab). Collected all `a[href^="/builds/"]` links: 64 endgame builds (URL = `https://d4builds.gg/builds/<slug>/`).

## 2. Per-build data

- Hidden iframes are blocked by the site, and full page loads lose script state, so the script used Gatsby client-side navigation (`window.___navigate(path)`) inside one page and waited for the gear and stats DOM to change.
- Variants: opened the "Build Variants" dropdown and read `.dropdown__option` texts. Each option was clicked in turn (the `?var=N` index does NOT match option order, so options were clicked, not URL-switched), then the page was read. Variant name = `.builder__variant__input` value.
- Per variant read:
  - gear: `.builder__gear__item` -> name, slot, rarity class (`builder__gear__name--mythic`, `--unique`, none = legendary aspect)
  - charms: `.builder__charm__icon` alt text (charm name)
  - seal: `.builder__seal__icon` (only a generic icon: `seal.png` / `seal_legendary.png`, no name)
  - stats: `.builder__stats__group` per slot -> ordered `.builder__stat` lines; a `greater__affix__button--filled` button marks a greater affix
- Page-level: "Updated on <date>." (`.builder__last__updated`), title line "(S16)"/"(S15)" tag, and the season selector (`.builder__dropdown__wrapper .dropdown__button`, e.g. "Season 16").
- Took about 10 minutes for 64 builds (117 variants); a second pass (about 8 minutes) read season label, title and updated date for every build.

## 3. Filtering

- Dropped builds whose season selector or title tag was Season 15 / S15: 18 builds (see `s16/skipped.txt`), including Penetrating Shot Rogue (title S15, updated 2026-11-29).
- Dropped variants named "S13" (14) or "S15" (1) inside Season 16 builds.
- Result: 45 builds, 66 variants, 711 records.

## 4. Conversion (JavaScript in page)

- Gear with rarity class mythic -> `mythic_unique`, unique -> `unique`; legendary (aspect) items skipped; empty slots skipped.
- Stat block chosen by slot name (`2H Weapon` uses the `Weapon` block).
- Stat lines: text before `Transfigure` = affixes; lines after `Transfigure` -> `transfigure` list; `Aspect Of ...` lines ignored; `Affix (Category - Name)` -> `tempered: true`, `tempering: "Category - Name"`; filled greater-affix button -> `greater_affix: true`.
- Charms: pieces Berú/Fer/Linta/Mlor/Phoba "of <set>" -> `set_charm` (later collapsed to one record per set, see below); any other charm name -> `unique_charm`.
- `last_updated` = the page date (no time available), stored as an ISO 8601 UTC timestamp with a placeholder time, `YYYY-MM-DDT00:00:00+00:00`.

## 5. Export and clean-up

- Saved via a Chrome download (Blob) to Downloads, copied here (Python): added `id`, and wrote `s16/builds.jsonl`.

## Known limits

- Seals not recorded (no name on the page).
- No masterworking data on this site.
- Rarity comes from colour classes; legendary aspects excluded.
- Data reflects the pages as of 2026-12-13/14.

## Set charms (all sources)

Individual charms of a set are interchangeable; only the set name matters. Per build variant, all pieces of one set are collapsed into a single `set_charm` record: `item` = set name (the part after "<piece> of ", e.g. "Wild Lightning", "the Threefold"), `piece_count` = number of pieces listed. The `set` / `charm_piece` fields from earlier versions no longer exist. Sources that name sets only (no pieces) produce the same record shape; their full set names (e.g. "Cain's Wild Lightning") are matched to the existing set names where possible.
