# Retrieval process - D4Guides

1. Class pages `https://d4guides.gg/en/builds/<class>?tab=meta` and `?tab=creator` list build cards (`a.build-card__link`, client-rendered, paginated with ">>"). All pages of both tabs were collected for the 8 classes: 91 builds. The cards show author and "Last update" (-> `last_updated`). Builds whose slug ends in `-leveling` (34) were dropped, leaving 57 endgame builds (the `type=endgame` URL filter did not filter them).
2. Each build page (`/en/build/<slug>`) was opened in Chrome (iframes are blocked). The Gear tab was clicked, then each "Build Variants" tab (`.variant-bar__tab`); cards `.d4-gear-stat-card` give name, rarity (`unique` / `mythic` / `legendary`), slot ("Helm - Mythic Unique") and stat lines `.d4-gear-stat-item` (greater affix = star marker, tempering = hammer marker). Lines after the "UNIQUE EFFECT" label are not stats. Gem/rune sockets -> `sockets`.
3. Only `unique` and `mythic` cards were kept (legendary aspects ignored). The "Leveling" variant of one build was dropped. Masterwork is shown only as a progress bar and is not recorded.
4. Talisman tab: the "SELECTION" list. Named seals -> `mythic_seal`; "<piece> of <set>" -> set charm; anything else -> `unique_charm`; "+1 Set count ..." lines ignored.
5. **Set charms**: individual charms in a set are interchangeable. One `set_charm` record per set (`item` = set name, `piece_count` = pieces listed).
6. `last_updated` = "Last update" on the build card (date only, stored as an ISO 8601 UTC timestamp with a placeholder time, `YYYY-MM-DDT00:00:00+00:00`). Season: all titles say Season 16.
7. Rarity: items marked unique where maxroll/d4builds/Icy/Mobalytics list them only as mythic were set to `mythic_unique`.
8. Data was collected in the browser (localStorage), downloaded as raw JSON, and converted with Python.
