# Retrieval process - Mobalytics

1. `https://mobalytics.gg/diablo-4/builds` is the "Verified Builds" list. "Show more" was clicked until it disappeared: 86 builds, all tagged Verified / Season 16 / End Game.
2. Each build page embeds its full data in `window.__PRELOADED_STATE__` (a React Query dump in the page HTML). From the same origin, each page's HTML was fetched, the state evaluated, and the document read: name, `updatedAt` (-> `last_updated`, date only, stored as an ISO 8601 UTC timestamp with a placeholder time, `YYYY-MM-DDT00:00:00+00:00`), tags, variant ids and titles (`childrenVariants`) and, per variant, `genericBuilder.slots` (slot, entity type/title/colour, gear stats with greater/masterwork flags, tempering stats, sockets).
3. Kept: `uniqueItems`, `seals`, `charms` entities. Ignored: aspects, chaos perks, triad powers, elixirs, divine gifts, generic "Seal" placeholder.
4. Categories: colour #60D34F charm -> set charm. Seals: mythic_seal, except Annihilus (in the seal slot) -> unique_charm. Other charms -> unique_charm. Gear: `unique`, or `mythic_unique` where Mobalytics colours it mythic or where maxroll/d4builds/Icy Veins list it only as mythic (12 items re-classified; Mobalytics' colour does not mark every mythic).
5. **Set charms**: individual charms in a set are interchangeable. One `set_charm` record per set per variant; `item` = set name (tail after "<piece> of "), `piece_count` = pieces listed.
6. Variants: every variant with equipment is recorded separately (including Starter variants), as on the other sources.
7. Data was moved from the browser through localStorage + a Blob download of the raw JSON, then converted with Python.
