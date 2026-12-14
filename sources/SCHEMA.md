# Data schema (applies to maxroll.gg and d4builds.gg)

Both sources produce two JSON Lines files (UTF-8, one JSON object per line):

- `s16/builds.jsonl`  : one record per build
- `s16/items.jsonl`   : one record per (build, variant, item)

The same schema is used in `sources\maxroll.gg\` and `sources\d4builds.gg\` (retrieval details: `PROCESS.md` in each folder); d4builds.gg adds a few fields (marked "d4b"). Every record has a `source` field equal to its folder name (e.g. `"maxroll.gg"`, `"d4builds.gg"`).

## Builds file

| field | type | notes |
|---|---|---|
| source | string | source site, same as the folder name (e.g. "maxroll.gg") |
| build | string | build name as shown (maxroll: e.g. "Blizzard Sorcerer"; d4builds: e.g. "Ball Lightning Sorc") |
| class | string | sorcerer, necromancer, barbarian, rogue, druid, paladin, warlock, spiritborn |
| url | string | link to the page describing the build |
| last_updated | string | ISO 8601 UTC timestamp (`YYYY-MM-DDThh:mm:ss+00:00`). Only maxroll provides a time; the other sources give a date only, stored as `T00:00:00+00:00` |
| variants | string[] | variant names on that build page |

## Items file

| field | type | notes |
|---|---|---|
| id | int | sequential within the file (not stable across re-runs) |
| source | string | as in builds file |
| build, class, url, last_updated | | as in builds file (repeated for easy filtering) |
| variant | string | build variant name (maxroll: Starter, Midgame, Endgame, ...; d4builds: free-text, e.g. "Speed Nameless (P300)") |
| item | string | item name; the main lookup key |
| category | string | `mythic_unique`, `unique`, `unique_charm`, `mythic_seal` (maxroll only), `set_charm` |
| slot | string | gear slot (Helm, Chest Armor, Gloves, Pants, Boots, Amulet, Ring, weapon types, Offhand ...), or `Charm` / `Seal` |
| aspect | string | maxroll only, optional: second name line shown on some unique items |
| stat_slot | string | slot label in the site's stat-priority view (e.g. Mainhand, Left Ring); absent for set charms |
| stat_priority | object[] | ordered, highest priority first; absent for set charms; see below |
| additional_stat_blocks | object[] | maxroll, optional: further stat blocks if the item is listed twice |
| transfigure | string[] | d4b only, optional: the site's "Transfigure" effects for that slot |
| piece_count | int | set_charm only: how many charms of that set the page lists (informational) |

### stat_priority entry

| field | type | notes |
|---|---|---|
| affix | string | affix text as shown (may include a multiplier prefix, e.g. "x28% Vulnerable Damage Multiplier", or "Unique Effect") |
| masterwork | bool | maxroll only: masterworking marker (↑) followed this affix |
| tempered | bool | affix is a tempered affix (maxroll marker ⚒; d4builds "(Category - Name)") |
| tempering | string | d4b only: tempering category, e.g. "Worldly Stability - Resource" |
| greater_affix | bool | d4b only: site marks a greater affix as wanted |

Flags are present only when true. List order = priority order.

## Categories

- `mythic_unique`, `unique`: gear items (rarity per the site).
- `unique_charm`: unique item in a talisman charm slot (e.g. Hellfire Torch).
- `set_charm`: one record per charm SET per build variant. Individual charm pieces (Berú / Fer / Linta / Mlor / Phoba) are interchangeable, so only the set matters: `item` = set name (e.g. "Wild Lightning", "the Threefold"), `piece_count` = number of pieces listed. No stat priority.
- `mythic_seal`: Talisman seal (maxroll: "Seal of the Diamond Mind", "Seal of the Golden Epiphany"); not recorded for d4builds.

## Example (maxroll)

```json
{"id": 140, "source": "maxroll.gg", "build": "Blizzard Sorcerer", "class": "sorcerer", "url": "https://maxroll.gg/d4/build-guides/blizzard-sorcerer-guide", "last_updated": "2026-12-13T13:50:43+00:00", "variant": "Endgame", "item": "Crown of Lucion", "category": "mythic_unique", "slot": "Helm", "stat_slot": "Helm", "stat_priority": [{"affix": "Cooldown Reduction", "masterwork": true}, {"affix": "Intelligence"}, {"affix": "Maximum Life"}, {"affix": "Armor"}, {"affix": "Unique Effect"}, {"affix": "Maximum Life"}]}
```

## Querying tips

- Reverse lookup: filter items by `item` (case-insensitive; names may differ slightly between sources), then group by `url`.
- The same item can appear in several variants of one build; deduplicate on (`url`, `item`) when you want builds only.

## Fields added by later sources

| Field | Type | Notes |
|---|---|---|
| role | string | Icy Veins: primary / optional / alternative. D4Guides: alternative, on talisman charms the guide lists as alternates |
| affix_id | string | In a stat entry: raw source stat id (Mobalytics) |
| range | string | In a stat entry: value range text (D4Guides) |
| implicit_stats | string[] | Implicit stat ids (Mobalytics) |
| tier / author / author_label | string | Builds file, D4Guides: tier letter, author, label |
| tags | string[] | Builds file, Mobalytics: verified/featured/activity/playstyle tags |
| tier | int | In a stat entry: priority tier (1 = highest); Icy Veins |
| item_specific | bool | In a stat entry: affix applies to this item only |
| sockets | string[] | Gem / runeword column text (Icy Veins) |

Sources: maxroll.gg, d4builds.gg, icy-veins.com, mobalytics.gg, d4guides.gg (each in its own folder, same file names). `variant` may be `(all variants)` for talisman records of sources without per-variant talismans.

## Source errors file

`s<season>/source-errors.json` (optional) lists confirmed errors in a site's own data, which are kept as scraped. It is a JSON array of `{ "url", "variant", "item", "note" }`, one entry per duplicate item in a build variant. See "Duplicate items" in `DEVELOPMENT.md`.
