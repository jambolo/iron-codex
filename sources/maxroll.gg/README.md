# Maxroll (maxroll.gg) source data

Data schema: see ..\SCHEMA.md (shared by all sources).

Source: https://maxroll.gg/d4/build-guides (82 non-leveling guides, re-scraped 2026-12-13, Season 16 "Tyrael's Gambit"; 291 variants, 1970 item records).

Files

- s16/builds.jsonl : one line per build (name, class, url, variants).
- s16/items.jsonl  : one line per (build, variant, item). Query by `item` to find builds.

Item record fields

- id, build, class, url (build page link), last_updated (page dateModified, ISO 8601 UTC), variant (Starter/Midgame/Endgame etc., as named on the page)
- item, category: mythic_unique | unique | unique_charm | mythic_seal | set_charm
- slot: gear slot / "Charm" / "Seal"; aspect: second name line shown on some unique items
- stat_slot: slot label used in the page's Stat Priority tab (e.g. Mainhand, Offhand, Left Ring)
- stat_priority: ordered list (highest priority first) of {affix, masterwork?, tempered?}
  masterwork=true  -> the page's masterworking arrow marker followed this affix
  tempered=true    -> the page's tempering marker followed this affix
  "Unique Effect" is the item's unique power as listed by the page.
- additional_stat_blocks: not used. An item that appears twice in a variant (as gear and in a charm slot) is two records, each with its own stat block
- set_charm: one record per set per variant (pieces are interchangeable): item = set name, piece_count = pieces listed. No stat priority.

Notes

- unique_charm = unique items (e.g. Hellfire Torch) shown in the Talisman charm slots; seals: only mythic seals are kept.
- Generic charms (rare/magic, "Charm 3: Ranks to X Skills") are not items and are omitted.
- Leveling guides excluded; Starter/Midgame/Endgame are variants inside each endgame guide.
- Marker position (masterwork/tempered following the affix) is inferred from page text order.
- last_updated is the guide page's own dateModified metadata, read 2026-12-13; also present in s16/builds.jsonl.
- class is the first tag under the guide title.
- Builds and items left out are listed in s16/skipped.txt.
- Correction 2026-12-14: set_charm is limited to Berú\/Fer\/Linta\/Mlor\/Phoba pieces; other named charm items are unique_charm.

## Manual corrections (s16)

- Auradin: the page has no class tag (its tags are only "Endgame" and the season); `class` set to `paladin` in the build and its item records.

## Fixes from the 2026-12-13 re-scrape

All 82 guides were scraped again and compared record by record with the repo. Existing gear records, rarities, aspects and stat priorities matched. Errors found and fixed:

- 10 guides on the build list were missing from the repo and were added (226 records): Hammer of the Ancients Barbarian, Mighty Throw Barbarian, Death Blow Barbarian, Upheaval Barbarian, Army of the Dead Necromancer, Wing Strikes Paladin, Clash Paladin, Razor Wings Spiritborn, Quill Volley Spiritborn, Arrow Storms Rogue. All carry the page tags "Endgame" and "Season 16 - Tyrael's Gambit".
- 63 `unique_charm` records had no `stat_slot` / `stat_priority` although the Stat Priority tab has a "Charm N" block for them (mostly Fists of Fate, Stone of Jordan, Herald of Zakarum and other uniques that also exist as gear). Added.
- Divine Lance Paladin: `piece_count` of 10 set_charm records was two or three times the number of pieces on the page (left over from the duplicated scrape noted earlier). Corrected to the page counts.
- Lightning Storm Druid and Stinger Spiritborn: `variants` in builds.jsonl lacked "Starter", which the page has (it holds no unique items, so there are no item records for it). Added.
- Build names: four builds kept the word "Endgame" from titles of the form "<name> Endgame Guide" (Incinerate Sorcerer, Blazing Scream Warlock, Sever Necromancer, Rock Splitter Spiritborn). Removed, as for every other guide (76 records).
- `class` is now read from the page's first tag (e.g. "Rogue"), not from any text match.
- `last_updated` refreshed from each page; Dance of Knives Rogue was updated by its author on 2026-12-14T07:49:16+00:00 and its records reflect the new page.
- The Starter seal "Alchemy" (Starter variant of Rapid Fire Rogue, Dance of Knives Rogue and Sever Necromancer) is a non-mythic seal and is not recorded; the seal is identified as the first Talisman entry, and only "Seal of ..." names are kept.
