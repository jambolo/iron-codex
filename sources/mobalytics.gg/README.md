# Mobalytics (mobalytics.gg) source data

- `s16/builds.jsonl` - 86 builds (`variants` = Mobalytics build variants such as Starter / End Game / Speed Mogger; `tags` = verified/featured/activity/playstyle).
- `s16/items.jsonl` - 1808 item records (schema: `..\SCHEMA.md`).
- Set charms: one record per set per variant (`item` = set name, `piece_count`).
- Extra fields: `affix_id` (raw Mobalytics stat id), `sockets`, `implicit_stats`.
- Stat priority = the order of the stats listed on the item (same data as "Expand Priority"). Affix names are the Mobalytics stat ids made readable ("cooldown-reduction" -> "Cooldown Reduction"); tempering stats keep their full id, e.g. "Worldly Endurance Maximum Life".

## Source errors (s16)

`s16/source-errors.json` lists errors in Mobalytics' own build data, kept as scraped: Ring of Red Furor (Deathblow) and Paingorger's Gauntlets (Bash) each appear twice in one build.
