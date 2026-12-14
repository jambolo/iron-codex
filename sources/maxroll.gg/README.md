# Maxroll (maxroll.gg) source data

Data schema: see ..\SCHEMA.md (shared by all sources).

Source: https://maxroll.gg/d4/build-guides (72 non-leveling guides, scraped 2026-12-13/14, Season 16 "Tyrael's Gambit").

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
- additional_stat_blocks: extra stat-priority blocks if the item name appears twice in the Stat Priority tab
- set_charm: one record per set per variant (pieces are interchangeable): item = set name, piece_count = pieces listed. No stat priority.

Notes

- unique_charm = unique items (e.g. Hellfire Torch) shown in the Talisman charm slots; seals: only mythic seals are kept.
- Generic charms (rare/magic, "Charm 3: Ranks to X Skills") are not items and are omitted.
- Leveling guides excluded; Starter/Midgame/Endgame are variants inside each endgame guide.
- Marker position (masterwork/tempered following the affix) is inferred from page text order.
- last_updated is the guide page's own dateModified metadata, read 2026-12-13/14; also present in s16/builds.jsonl.
- Correction 2026-12-14: set_charm is limited to Berú\/Fer\/Linta\/Mlor\/Phoba pieces; other named charm items are unique_charm.

## Manual corrections (s16)

- Auradin: `class` was `unknown`; set to `paladin` in the build and its item records.
- Divine Lance Paladin: removed 28 item records that repeated earlier records of the same build exactly (a scrape artifact).
