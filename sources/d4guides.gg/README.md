# D4Guides (d4guides.gg) source data

- `s16/builds.jsonl` - 57 builds (`tier` S/A/B, `author`, `author_label`, `variants`).
- `s16/items.jsonl` - 831 item records (schema: `..\SCHEMA.md`). `variant` is Midgame / Endgame / Push / Speedfarm etc. as named on the site; talisman records use `(all variants)` because the Talisman tab is not per variant.
- Stat entries: `affix` (value range removed), `range` (e.g. "+[811 - 1110]"), `greater_affix`, `tempered`. Stat order is the order shown on the site.
- Set charms: one record per set (`item` = set name, `piece_count`).
