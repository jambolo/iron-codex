# Retrieval process - Icy Veins

1. Class pages `/d4/<class>/builds/` listed all builds (71). 23 leveling builds were excluded, leaving 48 endgame builds (`/d4/guides/<slug>-build/`).
2. Each page was fetched in Chrome with `fetch()` + `DOMParser` (pages are server-rendered).
3. Gear table (two templates: "Gear Slot | Affixes (ranked by priority) | Temper | Gem/Runeword" and "Slot | Gearing Affixes | Tempering Affixes | Gem / Runeword"). Items are `.tooltip-spell-name` spans with `data-item-quality`; only `unique` and `mythic` are kept. Affix lines come from `<br>`-separated cells; tiers "1. a, b / 2. c" become `tier` on each stat; a greater-affix icon sets `greater_affix`; the Temper column gives `tempered`/`tempering`.
4. `role`: first item in a slot = `primary`; text after the item containing "optional" = `optional`; otherwise `alternative`. Starter legendary aspects are skipped.
5. Talisman section is prose: unique charms and seals are anchors with unique/mythic quality; set names are matched in the text against the known set names from maxroll (normalised for case/apostrophes/leading "the"). Charms in a set are interchangeable, so there is **one `set_charm` record per set** (`item` = set name, no piece).
6. Anchors in the talisman prose that are known gear (not charms) in other sources were dropped (20 records); 1 empty name dropped.
7. `last_updated` = date of the latest changelog entry (date only, stored as an ISO 8601 UTC timestamp with a placeholder time, `YYYY-MM-DDT00:00:00+00:00`). The page also shows an "Updated:" stamp that can be later (e.g. Blessed Shield Paladin: changelog 2026-11-29, stamp 2026-12-02); the changelog date was used consistently. Misspelled/odd date formats were handled by hand.
8. Season filter: titles and changelogs were checked; 2 builds dropped (see `s16/skipped.txt`).
9. Rarity: where maxroll/d4builds list an item only as mythic, Icy items marked unique were set to `mythic_unique` (10 items).
10. Data was extracted in the browser, gzip+base64 encoded, and written to this folder (Chrome Blob downloads did not land in Downloads this time).
11. Post-processing: the site writes apostrophes as `’` (U+2019); these were converted to straight apostrophes (`'`) so item names match the other sources (36 `item` values across 14 names, 5 `affix` values).
