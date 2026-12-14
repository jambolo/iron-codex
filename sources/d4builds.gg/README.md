# D4Builds (d4builds.gg) source data

Source: https://d4builds.gg/ Meta Builds, Season 16, Endgame tab (64 builds listed; 45 kept). Scraped 2026-12-13/14.
Same schema as maxroll.gg; see ..\SCHEMA.md. Files: s16/builds.jsonl (build index), s16/items.jsonl (build x variant x item).

Differences from maxroll data
- source = "d4builds.gg" on every record.
- last_updated comes from the page's "Updated on" line, which is a date; the site gives no time. It is stored as an ISO 8601 UTC timestamp with a placeholder time, `YYYY-MM-DDT00:00:00+00:00`.
- Rarity comes from the page's item colour class (mythic / unique); legendary aspect items are skipped.
- stat_priority entries: {affix, greater_affix?, tempered?, tempering?}. greater_affix = site marks this affix as wanted greater;
  tempering = the site's tempering category, e.g. "Worldly Stability - Resource". No masterworking data on this site.
- transfigure: list of the site's "Transfigure" effects for that slot (when present).
- stat_slot is the Gear Stats group used for the item (2H Weapon -> Weapon).
- Seals are NOT recorded: the page only shows a generic seal icon (seal.png / seal_legendary.png), no name.
- set_charm = one record per set per variant (pieces are interchangeable): item = set name, piece_count = pieces listed. Other named charm items are unique_charm.

Filtering applied
- Builds labelled Season 15 / (S15) were dropped (18 builds, listed in s16/skipped.txt).
- Variants named S13 / S15 inside Season 16 builds were dropped (15 variants).
- Penetrating Shot Rogue: titled (S15), last updated 2026-11-29 (a Season 15 build despite the Season 16 selector); dropped.

Verification
- Re-scraped 2026-12-13: 64 builds on the site, 45 kept after the season filter above. The 45 builds and 565 item records matched the repo exactly; nothing was changed.
