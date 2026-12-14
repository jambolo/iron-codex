# D4Guides (d4guides.gg) source data

- `s16/builds.jsonl` - 57 builds (`tier` S/A/B, `author`, `author_label`, `variants`).
- `s16/items.jsonl` - 1111 item records (schema: `..\SCHEMA.md`). `variant` is Midgame / Endgame / Push / Speedfarm etc. as named on the site. Talisman records are per variant, like gear: the Talisman tab changes with the selected variant.
- Stat entries: `affix` (value range removed), `range` (e.g. "+[811 - 1110]"), `greater_affix`, `tempered`. Stat order is the order shown on the site.
- `transfigure`: the card's transfigure line (an aspect or affix name), when present. It is not a stat.
- Rarity (`unique` / `mythic_unique`) is exactly what the card shows for that variant. The same item can be unique in Midgame and mythic in Endgame.
- Set charms: one record per set (`item` = set name, `piece_count`).

## Manual corrections (s16)

None. The earlier correction (three talisman charms moved from `(all variants)` to `Endgame` with `role: "alternative"`) is no longer needed: with per-variant talisman records those charms are simply part of the Endgame talisman.

## Fixes from the 2026-12-13 re-scrape

All 57 build pages were scraped again and the files regenerated. Builds, variants and gear items and stats matched the earlier data, except:

- **Talisman is per variant.** The earlier scrape read the Talisman tab once and wrote it as `(all variants)`. The selection differs between variants on all 57 builds (for example, Midgame usually has no mythic seal or Hellfire Torch). 274 `(all variants)` records were replaced by 554 per-variant records.
- **Rarity as the site shows it.** 14 Midgame items had been changed from `unique` to `mythic_unique` to match other sites. They are `unique` again: Litany of Sable, Fleshrender, Howl from Below, Vengeful Sinew, The Gloom Ward, Flamescar, Raiment of the Sea, Loyalty's Mantle (3 builds), March of the Stalwart Soul, Red Sermon, Scourge of Duriel, Cage of Madness.
- **Transfigure lines were stored as stats.** On 104 records the transfigure line (and, on 13 of them, the aspect description under it) had been appended to `stat_priority`. They are now in `transfigure`; the description text is dropped.
- Non-breaking spaces in two item names on the site (Galvanic Azurite, Sunstained War-Crozier) are converted to normal spaces, as before.
