# Icy Veins (icy-veins.com) source data

- `s16/builds.jsonl` - 46 builds (one `Default` variant each; Icy Veins has no variants).
- `s16/items.jsonl` - 284 item records, schema in `..\SCHEMA.md`.
- `s16/skipped.txt` - builds not included. `PROCESS.md` - how the data was retrieved.

Icy-Veins-specific fields: `role` (primary / optional / alternative), `tier` on each stat entry, `sockets`, `item_specific` stat entries.
Set charms: one record per set (`item` = set name), see `..\SCHEMA.md`.

## Manual corrections (s16)

- Removed 9 `alternative` records created by item names mentioned in another slot's description: In-Geom as a Ring (Rapid Fire, Dance of Knives, Flurry and Barrage Rogue; Ball Lightning Sorcerer) and Esu's Heirloom as an Amulet (Crackling Energy, Fireball, Charged Bolts and Ball Lightning Sorcerer). The scraper should not turn such references into items.
