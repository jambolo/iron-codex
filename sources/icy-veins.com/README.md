# Icy Veins (icy-veins.com) source data

- `s16/builds.jsonl` - 46 builds (one `Default` variant each; Icy Veins has no variants).
- `s16/items.jsonl` - 378 item records, schema in `..\SCHEMA.md`.
- `s16/skipped.txt` - builds not included. `PROCESS.md` - how the data was retrieved.

Icy-Veins-specific fields: `role` (primary / optional / alternative), `tier` on each stat entry, `sockets`, `item_specific` stat entries.
Set charms: one record per set (`item` = set name), see `..\SCHEMA.md`.
Rarity (`unique` / `mythic_unique`) is the page's own `data-item-quality` for that build. A unique in the gear table's "Unique Charm" slot is `unique_charm`.

## Manual corrections (s16)

- Removed 9 `alternative` records created by item names mentioned in another slot's description: In-Geom as a Ring (Rapid Fire, Dance of Knives, Flurry and Barrage Rogue; Ball Lightning Sorcerer) and Esu's Heirloom as an Amulet (Crackling Energy, Fireball, Charged Bolts and Ball Lightning Sorcerer). The scraper should not turn such references into items.

## Fixes from the 2026-12-13 re-scrape

All 48 endgame pages were fetched again and compared with the data. Build list, names, classes, changelog dates and the stats of the existing gear records matched. Fixed:

- **Missing gear (64 records, 18 builds).** The first scrape parsed two gear-table layouts. The barbarian (7 builds), paladin (6) and spiritborn (5) guides use others, with the item in its own "Aspect / Unique" column, and got no gear records at all. They are now parsed (see `PROCESS.md`, step 3).
- **Rarity as the site shows it (20 records).** Items changed from `unique` to `mythic_unique` to match other sites are `unique` again: In-Geom (5 builds), Ring of Starless Skies (7), Howl from Below, Heir of Perdition, Vengeful Sinew, Raiment of the Sea, The Eightfold Idol, Litany of Sable, Cage of Madness, Ae'grom's Schism.
- **Accord of the Wilds** (Wolf Companion Druid, "Unique Charm" slot): `unique` -> `unique_charm`.
- **Missing set charms (22 records).** Necromancer and warlock guides name sets through piece links ("Fer of the Waking Touch") instead of plain text, so no set was recorded for those 12 builds. Sets are now also taken from piece links in the talisman section. A set named only as "Hellfire Torch of <set>" (the torch's own set bonus) is not counted.
- **Talisman charms dropped because other sites list the name as gear (18 records restored).** Each was checked against the page text:
  - recommended charm, added: Rage of Harrogath (Upheaval Barbarian), Crown of Lucion (Hammer of the Ancients Barbarian), The Grandfather and Endurant Faith (5 necromancer builds), Morlu Fleshward (Tortured Saws Demons Warlock), Scepter of the Three (Abaddon Summoner Warlock), Ring of the Midday Hunt (Payback and Quill Volley Spiritborn, from the charm table);
  - substitute charm, added with `role: "alternative"`: Condemnation (Rapid Fire and Barrage Rogue; "if you have the Azurewrath Sword equipped, insert Condemnation instead");
  - only a mention of worn gear, still not recorded: Ramaladni's Magnum Opus (Dust Devil and Basic Cleave Barbarian), Rod of Kepeleke (Payback and Quill Volley Spiritborn).
- **Wrong charms (2 records).** Hammer of the Ancients Barbarian: Ring of Red Furor was recorded as a charm, but the text names it as the worn ring that the Crown of Lucion charm triggers; removed (it is now a gear record). Withering Fist Spiritborn: the charm table lists Sunstained War-Crozier, not Protean Heart; replaced.

## Fix from the 2026-12-14 talisman re-scrape

The talisman section of all 46 builds was read again. Icy Veins presents charms as a menu: a `Final setup ...` list of what is actually worn, then `Chase Unique Charms:`, `Noteworthy Unique Charms:`, `Chase Seals:` and `Noteworthy Seals:` lists of upgrade targets. The first scrape recorded both kinds the same way, so five necromancer builds appeared to wear 8 or 9 charms in 6 slots.

- 24 records gained `role: "alternative"`: the items that appear only under an options heading. Nothing else changed, and no record was added or removed.
- Affected builds: Corpse Explosion, Bone Spirit, Army of the Dead, Mendeln Summoner and Golem Summoner Necromancer (Seal of the Diamond Mind, Will of Rathma, Annihilus, Endurant Faith, and on Golem Summoner also Bloodless Scream), and Auradin Paladin (The Furnace, Stone of Jordan and Blood-Mad Idol, its three stated options for the final charm slot).
- An item named under both an options heading and the `Final setup` list stays unroled, because the guide does recommend wearing it: Hellfire Torch, Blood-Mad Idol and The Grandfather on the necromancer builds.
- Seal of the Diamond Mind is marked `alternative` on those five builds: the final setup calls for a Legendary Seal with +1 Charm Slot, which is generic and so not recorded, and lists the mythic seal only as a chase item.
- No build variant now holds more than 6 charms counting its seal.
