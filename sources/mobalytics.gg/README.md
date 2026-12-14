# Mobalytics (mobalytics.gg) source data

- `s16/builds.jsonl` - 86 builds (`variants` = Mobalytics build variants such as Starter / End Game / Speed Mogger; `tags` = verified/featured/activity/playstyle).
- `s16/items.jsonl` - 1808 item records (schema: `..\SCHEMA.md`).
- Set charms: one record per set per variant (`item` = set name, `piece_count`).
- Rarity: `mythic_unique` when the page shows the item in mythic purple for that variant, else `unique` (see PROCESS.md step 4).
- `last_updated` = the page's `updatedAt`, a full UTC timestamp.
- Extra fields: `affix_id` (raw Mobalytics stat id), `sockets` (gem ids), `transfigure` (transfigure stat ids). Stat entries can carry `masterwork`, `greater_affix` and `tempered`.
- Stat priority = the order of the stats listed on the item (same data as "Expand Priority"). Affix names are the Mobalytics stat ids made readable ("cooldown-reduction" -> "Cooldown Reduction"); tempering stats keep their full id, e.g. "Worldly Endurance Maximum Life".

## Source errors (s16)

`s16/source-errors.json` lists errors in Mobalytics' own build data, kept as scraped: Ring of Red Furor (Deathblow) and Paingorger's Gauntlets (Bash) each appear twice in one build.

## Open question

Annihilus sits in the seal slot of four variants with rarity "Unique". It is recorded as `unique_charm` with slot "Season 12 Seal"; the schema has no category for a unique seal.

## Fixes from the 2026-12-13 re-scrape

All 86 builds (248 variants) were fetched again and compared with the repo. Builds, variants, items, slots, stats, sockets, transfigure values and set piece counts matched. Errors found and fixed:

- Rarity: 520 records (116 different items) were `unique` although the page shows them in mythic purple (the variant's `isMythic` flag). Now `mythic_unique`.
- Rarity: 19 records had been changed to `mythic_unique` to match other sites although Mobalytics shows them as unique in that variant. Reverted to `unique`: Loyalty's Mantle x8, Litany of Sable x2, The Eightfold Idol x2, In-Geom x2, Flamescar x2, March of the Stalwart Soul, Vengeful Sinew, Cage of Madness. The other records of the 12 re-classified items are mythic on the page as well.
- Totals are now 330 `unique` and 601 `mythic_unique` (were 831 and 100).
- 82 tempered stats are marked for masterworking on the page; the `masterwork` flag had been dropped for tempered stats. Added.
- `last_updated` now holds the page's full `updatedAt` timestamp instead of the date with a placeholder time (all dates were already correct).
- The two source errors (Ring of Red Furor in Deathblow, Paingorger's Gauntlets in Bash) are still on the pages; `s16/source-errors.json` is unchanged.
