# Retrieval process: maxroll.gg

Data schema: see ..\SCHEMA.md (shared by all sources).

Retrieved 2026-12-13/14 with Claude in Chrome (a real browser tab; the site is rendered client-side).

## 1. Build list
- Page: https://maxroll.gg/d4/build-guides (Season 16 - Tyrael's Gambit).
- Collected every link containing `/d4/build-guides/`, de-duplicated, and dropped slugs containing "level" (leveling guides). Result: 82 endgame guides (the first scrape collected only 72; the list must be read after the page has finished rendering, and the count checked against the page).
- Guide URL = `https://maxroll.gg/d4/build-guides/<slug>` (most slugs end in `-guide`; two do not, e.g. `cataclysm-druid-build-guide`).

## 2. Per-guide equipment data
- The Equipment planner is an embed (`.d4t-embed-host`) that stays empty until the "Equipment" heading is scrolled into view.
- Each guide was loaded in a hidden same-origin iframe from the build-guides page; the script scrolled the Equipment heading into view, then waited for the planner container (`[class*="Section__main"]`).
- Variants = the planner's variant tabs (Starter, Midgame, Endgame, and build-specific ones such as Bossing, Pushing). For each variant the script clicked the variant tab, then the "Equipment" tab and the "Stat Priority" tab, saving `innerText` of the container each time.
- First scrape: 3 iframes in parallel, about 8 minutes for 72 guides. Re-scrape 2026-12-13: one iframe, one guide at a time (about 15 s per guide, 82 guides); 5 guides timed out waiting for the planner and succeeded on a second pass with a longer wait.
- The variant tabs (`button[class*="VariantBar__tab_"]`) are outside the nearest planner section; walk up from `[class*="equipment_Section__main"]` to the first ancestor that contains them, or only the default variant is captured.
- Class = the first tag of the page (`[class*="Tags"] [class*="tag"]`: class, skill, "Endgame", season). Auradin has no class tag.
- Raw text per guide was kept in the page (not saved to disk).

## 3. Last-updated timestamp
- Each guide's HTML contains `dateModified` (ISO 8601 UTC, e.g. `2026-12-13T13:50:43+00:00`). Fetched with `fetch()` from the page and stored as `last_updated`.

## 4. Parsing (JavaScript in page)
Equipment tab text, lines before `RUNES`:
- A rarity line (`Mythic Unique <slot>`, `Unique <slot>`, `Legendary <slot>`, ...) ends an item group. Lines since the previous rarity line are the group: first line = item name, second (if any) = aspect.
- Kept only groups whose rarity contains "Unique": `mythic_unique` if "Mythic", else `unique`.
Talisman (lines after `TALISMAN` up to the next ALL-CAPS header such as ENCHANTMENTS/OATH):
- Skipped placeholder `Charm` lines and rarity lines (e.g. `Legendary Horadric Seal`).
- The first Talisman entry is the seal: `Seal of ...` -> `mythic_seal`, any other name (e.g. `Alchemy`) is a non-mythic seal and is skipped. For the remaining entries: `<one word> of <set>` -> `set_charm`; anything else -> `unique_charm`.
Stat Priority tab text (after the `Compact` legend line):
- Each slot is a header (Helm, Chest Armor, Left Ring, Mainhand, Seal, Charm 1, ...) followed by the item name and its affixes in priority order.
- For each kept item, the block from its name to the next slot header is its stat priority. Blocks are matched by item name in page order, gear records first, each block used once, so a unique that is worn as gear and also sits in a charm slot gets its own "Charm N" block (the first scrape left 63 such charm records without stats). `↑` after an affix = masterwork priority; `⚒` after an affix = tempered affix (position inferred from text order). "Unique Effect" is kept as an affix line.
- Set charms have no individual stat priority on the site (charm slots 2-6 are generic charms), so none is recorded.

## 5. Export and clean-up
- Records were generated in the page and saved through a Chrome download (Blob) to Downloads, then copied into this folder.
- Post-processing (Python): dropped the 3 records where the Starter "seal" (`Alchemy`) was mis-read as a unique charm; added `set` and `charm_piece` for set charms; later corrected `set_charm` to only Berú, Fer, Linta, Mlor, Phoba pieces (other `X of Y` names became `unique_charm`); added sequential `id`; wrote `s16/builds.jsonl`; added `last_updated` to all records.

## 6. Verification (re-scrape 2026-12-13)
- The parser was re-run on fresh page text and its output diffed against the repo by (url, variant, item, slot). Differences and fixes are listed in README.md.
- Checks before writing: no duplicate (url, variant, item, slot); every non-set record has a stat block; charm records map to "Charm N" blocks and gear records to gear blocks; every build has records; set piece counts are counted from one variant text only.

## Known limits
- Legendary items/aspects are deliberately excluded.
- Generic charms and non-mythic seals are excluded.
- Marker placement (masterwork/tempered) is inferred from text order.
- Data reflects the pages as of 2026-12-13/14; re-run to refresh.

## Set charms (all sources)
Individual charms of a set are interchangeable; only the set name matters. Per build variant, all pieces of one set are collapsed into a single `set_charm` record: `item` = set name (the part after "<piece> of ", e.g. "Wild Lightning", "the Threefold"), `piece_count` = number of pieces listed. The `set` / `charm_piece` fields from earlier versions no longer exist. Sources that name sets only (no pieces) produce the same record shape; their full set names (e.g. "Cain's Wild Lightning") are matched to the existing set names where possible.
