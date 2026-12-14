# Scraping guide for Diablo IV build sources

Instructions for an agent that scrapes build guide sites and writes the source data for Iron Codex. Iron Codex is a website that answers "which builds use this unique item?". It builds one database per season from the files you produce.

These rules come from problems found in the Season 16 data. Follow them, and the data will pass the Iron Codex validator without hand fixes.

## 1. What to deliver

For each site and season, write this layout. The folder name is the site's domain.

```
sources/<site>/
  README.md               what the data contains, site-specific fields, manual corrections
  PROCESS.md              how it was retrieved, step by step, so it can be re-run
  s<season>/              e.g. s16
    builds.jsonl          one record per build
    items.jsonl           one record per (build, variant, item)
    skipped.txt           builds and variants left out, and why
    source-errors.json    optional: confirmed errors in the site's own data
```

Both `.jsonl` files are UTF-8 with one JSON object per line and a final newline. Format records like the existing files, with `", "` and `": "` separators.

The record schema is in `sources/SCHEMA.md`. The validator rejects any field it doesn't know. To add a field, add it to `SCHEMA.md` and to `ITEM_SPEC` or `BUILD_SPEC` in Iron Codex's `src/tools/season-db.ts`, or report that it needs adding.

### Build record

| Field | Rule |
| --- | --- |
| `source` | Required on every record, and equal to the folder name (e.g. `"maxroll.gg"`) |
| `build` | Build name as the site shows it |
| `class` | One of `barbarian`, `druid`, `necromancer`, `paladin`, `rogue`, `sorcerer`, `spiritborn`, `warlock` |
| `url` | Build page URL; unique within the source; the key that links items to builds |
| `last_updated` | `YYYY-MM-DDThh:mm:ss+00:00`. Use the real time if the site gives one, otherwise `T00:00:00+00:00` |
| `variants` | Variant names in page order, including a variant that has no item records (maxroll Starter variants with no uniques). Leave out only a variant with no equipment at all. A site without variants uses `["Default"]` |

### Item record

| Field | Rule |
| --- | --- |
| `source`, `build`, `class`, `url`, `last_updated` | Copied exactly from the item's build record |
| `variant` | One of the build's `variants`, or `(all variants)` only for site sections that truly apply to every variant (none did in S16) |
| `item` | Item name as the site shows it, with straight apostrophes |
| `category` | `mythic_unique`, `unique`, `unique_charm`, `set_charm` or `mythic_seal` (see section 3) |
| `slot` | The site's slot label (see section 4) |
| `stat_slot`, `stat_priority`, … | Optional, as in `SCHEMA.md` |
| `role` | `alternative` on any item the guide lists as a substitute rather than part of the build (see section 5) |
| `id` | Optional sequential number. It is ignored, so it doesn't need to stay stable |

## 2. Before you hand data over

Run the Iron Codex validator against your output whenever you have access to the repo:

```sh
pnpm build
pnpm tool:build-db 16
```

Use `pnpm`, not `npx`. Run from the repo root, `npx` fails with `EBADDEVENGINES`.

The validator writes nothing for a season with errors, and it prints each error as `file:line: message`. Fix every error, or explain each one in your report. The checks are:

- the record matches the schema: no unknown or missing fields, correct types, a valid class and category, and a `last_updated` in the right format;
- `source` equals the folder name;
- each build `url` is unique;
- each item's `url` matches a build, and its `build`, `class` and `last_updated` equal that build's;
- each item's `variant` is in its build's `variants` or is `(all variants)`;
- each `slot` maps to a slot the class has;
- no two item names differ only in case, accents or punctuation;
- no build variant has the same item twice, except as allowed in section 5;
- no item is used as more than one kind: unique, set charm or seal.

If you can't run the validator, check the same rules yourself in a script before delivering.

## 3. Categories: what an item is vs. how it is used

**Mythic is a property of a unique item, not a separate item.** A build that lists Tibault's Will as mythic uses a Tibault's Will unique that has the mythic property. Another build that lists the same item as unique is not a disagreement.

- Record `mythic_unique` or `unique` exactly as **this site** shows it for **this build**.
- Do not change one site's rarity to match other sites. In S16, the d4guides, Icy Veins and Mobalytics scrapes did this, and it was wrong.
- Rarity can differ between variants of one build. d4guides shows many items as unique in Midgame and mythic in Endgame, and Mobalytics has a mythic flag on each slot of each variant. Read it per variant.

**Every unique item, mythic or not, can be made into a unique charm with the same name.** `unique_charm` describes a use: a unique item placed in a talisman charm slot.

- A unique in a charm slot is `unique_charm`, even if the site colours it as a normal unique. Icy Veins had Accord of the Wilds as `unique` in its "Unique Charm" slot.
- A guide can list far more charms than the six slots hold. That is a menu, not a loadout: mark the items under its "chase", "noteworthy" or "options" headings `role: "alternative"`, and leave the ones it says to wear unroled.
- A charm whose name is also a gear item is still valid. Don't drop talisman entries because other sources use the same name as gear. S16 Icy Veins dropped 20 such records, which may have removed real charms. Decide from the page whether a name is a recommended charm or just a mention (see section 5).

**Set charms:** the pieces Berú, Fer, Linta, Mlor and Phoba "of <set>" are interchangeable. Some sources mistakenly refer to a set as "<piece> of <set>", when referring to the set.

- Write one `set_charm` record per set per variant. `item` is the set name, the part after "<piece> of ", such as `Wild Lightning` or `the Threefold`. `piece_count` is the number of pieces listed.
- Only those five piece names make a set charm. Any other "X of Y" charm name is a `unique_charm`. Maxroll originally classified these wrongly.
- When a site names only the set, match its name to the existing set names. For example, "Cain's Wild Lightning" is `Wild Lightning`.
- A site can name a set in more than one way on the same page. Icy Veins writes some sets as plain text and others as a piece link ("Fer of the Waking Touch", `data-item-quality="set"`). The S16 scrape matched plain text only and recorded no sets for 12 necromancer and warlock builds. Take sets from both.
- "Hellfire Torch of <set>" describes the torch's own set bonus, not a set charm. Don't count it as a piece.

**Seals:** named seals are `mythic_seal`. A non-mythic seal can also have a name: maxroll's Starter variants show a legendary seal called "Alchemy". Use the seal's rarity or slot, not only its position in a list, to tell it from a charm. Skip generic placeholders, such as d4builds' unnamed seal icon, Mobalytics' "Seal" entries (rarity "Legendary") and "Ancestral Horadric Seal".

**Excluded:** legendary items and aspects, generic rare or magic charms, chaos perks, triad powers, elixirs and divine gifts.

**Stat lines are not all stats.** An item card can also list a transfigure effect, a Horadric set bonus, and the unique power's description. Put a transfigure line in `transfigure` and drop the others. In S16, d4guides had 104 records with the transfigure line, and sometimes the aspect text under it, appended to `stat_priority`.

## 4. Slots

Iron Codex maps each site's slot names to one standard set, so record the site's own label in `slot`. Where the site has a separate stat-priority label, record it in `stat_slot`; that label often tells main hand from offhand.

The standard slots are Helm, Chest Armor, Gloves, Pants, Boots, Amulet, Ring, Charm, Seal, plus each class's weapon slots:

| Class | Weapon slots |
| --- | --- |
| barbarian | Bludgeoning Weapon, Slashing Weapon, Dual-Wield Weapon 1, Dual-Wield Weapon 2 |
| rogue | Dual-Wield Weapon 1, Dual-Wield Weapon 2, Ranged Weapon |
| druid, necromancer, paladin, sorcerer, warlock | Weapon, Offhand |
| spiritborn | Weapon |

The slot labels seen in S16 all map. They include weapon types in `slot` with Mainhand or Offhand in `stat_slot` (maxroll), "Dual-Wielded Weapon Slot #2", "Two-Handed Slashing", "Season 12 Charm 3", "Unique Charm" and "Wand or Sword".

If a site uses a label that isn't recognizable as one of the slots above, the validator fails. Report the new label so the mapping (`normalizeSlot` in `src/tools/season-db.ts`) can be extended. Don't invent a slot name.

## 5. Duplicate items in a build

A build variant can have only one of each unique item, counting its charm form. A build can't have both a `<name>` item and a `<name>` charm. A record in `(all variants)` counts as being in every variant.

1. **A duplicate usually means a scraping error.** Find and fix the cause in the scraper. Don't just delete the extra record.
2. **A duplicate is allowed when either record has `role: "alternative"`.** An alternative replaces something else, so it isn't worn alongside it.
3. **A duplicate can be an error on the site itself.** If the page really lists the item twice, keep both records as scraped and add an entry to `s<season>/source-errors.json`:

   ```json
   [{ "url": "<build url>", "variant": "<variant>", "item": "<item>", "note": "<what the page shows>" }]
   ```

   The validator then warns about it instead of failing. Only add an entry after confirming it on the live page. S16 has two, both on Mobalytics: Ring of Red Furor in Deathblow and Paingorger's Gauntlets in Bash.

These duplicates occurred in S16, with their causes:

| Site | What happened | Fix in the scraper |
| --- | --- | --- |
| maxroll.gg | Divine Lance Paladin's variants were captured twice: 28 identical records | Collect each (build, variant) once and drop exact repeats before writing |
| icy-veins.com | An item named in another slot's text became an `alternative` record. In-Geom became a Ring and Esu's Heirloom an Amulet, in 9 builds | Only take items that are the slot's own recommendation. Skip a name that refers to an item in another slot, e.g. "use this if you don't have Esu's Heirloom" |
| d4guides.gg | The Talisman tab was read once and written as `(all variants)`, but it changes with the selected variant. An Endgame charm then sat in Midgame next to the same item as gear | Read the Talisman tab for every variant. Before using `(all variants)`, switch variants and check that the section really stays the same |
| maxroll.gg | The same double capture of Divine Lance Paladin also doubled `piece_count` on its set charms. Removing the repeated records did not fix the counts | Fix the cause of a duplicate, then regenerate that build. Don't patch the output |
| icy-veins.com | Hammer of the Ancients Barbarian: Ring of Red Furor was recorded as a charm. The text names it as the worn ring that the recommended charm (Crown of Lucion) triggers | Read the sentence. The item the charm "works with" is gear, not the charm |

## 6. Builds, variants and seasons

- **Filter by season on every build, not by the site's season selector.** d4builds listed 18 Season 15 builds under its Season 16 selector. One, Penetrating Shot Rogue, showed "(S15)" only in its title. Check the title, any season tag and the changelog. List dropped builds in `skipped.txt`.
- **Check that every build has gear.** A build with talisman records and no gear records means the gear parser failed on that page. In S16, 18 Icy Veins builds (all barbarian, paladin and spiritborn guides) had no gear because their tables use a layout the parser didn't know.
- **Filter variants too.** d4builds had variants named "S13" and "S15" inside Season 16 builds, and a d4guides build had a "Leveling" variant.
- **Exclude leveling guides.** URL filters were unreliable: d4guides' `type=endgame` filter didn't remove them. Leveling slugs contain `level` or end in `-leveling`.
- **Take `class` from the page's class field or the guide's section, never from the build name.** Build names can be portmanteaus, like "Auradin" for Aura Paladin. On maxroll the class is the first tag under the title (class, skill, "Endgame", season); Auradin has no class tag, so its class is a documented manual correction. The maxroll scraper wrote `class: "unknown"` for Auradin. If the class can't be found, stop and report it; don't write `unknown`.
- **Pick one date source per site and use it consistently.** Icy Veins shows both a changelog date and an "Updated:" stamp that can differ; S16 used the latest changelog entry. Note the choice in `PROCESS.md`.

## 7. Text cleanup

- Convert curly apostrophes (`’`, U+2019) to `'` in item names and affixes. Icy Veins uses curly ones, which created 14 mismatched item names.
- Keep accents that are part of a name, such as `Mjölnic Ryng` and `Berú`.
- Convert non-breaking spaces (U+00A0) to normal spaces. d4guides has them inside two item names (Galvanic Azurite, Sunstained War-Crozier), which the validator reports as names that differ only in punctuation.
- Trim whitespace. Don't change case or wording to match other sites; Iron Codex keeps a hand-made `sources/aliases.json` for spelling variants.
- Drop empty names (Icy Veins had one).

## 8. Retrieval techniques that worked

| Site | Rendering | Approach |
| --- | --- | --- |
| maxroll.gg | Client-side; the planner embed loads only when scrolled into view | Load each guide in a hidden same-origin iframe from the build-guides page, scroll the Equipment heading into view, then click each variant tab and the Equipment and Stat Priority tabs. Find the variant buttons (`button[class*="VariantBar__tab_"]`) by walking up from the planner container until an ancestor contains them: the nearest `PlannerSection` element does not, and a scraper that stops there reads only the default variant without any error. Stat Priority is the default tab, so click Equipment explicitly. Get `last_updated` from `dateModified` in the page HTML, and the class from the first tag under the title. About 15 s per guide when loaded one at a time; a few guides time out waiting for the planner, so run a second pass over the failures with a longer wait. Read the build list only after the list page has finished rendering and check its length (S16: 82 guides) |
| d4builds.gg | Gatsby app; data isn't in the static HTML or `page-data` | Iframes are blocked and full page loads lose script state, so navigate with `window.___navigate(path)` inside one page. Click each variant option: the `?var=N` index doesn't match option order. After navigating, wait until the "Updated on <date>" line is filled in before reading: the gear DOM appears first. Empty gear slots render as an item named after the slot with slot text "Empty"; skip them. The offhand stat group is named after the item type (Shield, Focus, Totem), not "Offhand" |
| d4guides.gg | Client-rendered; iframes blocked; no client-side router, so every build needs a full page load | Keep the per-page script in localStorage and run it after each navigation. Click the Gear tab, then each variant tab; then the Talisman tab, then each variant tab again. **The Talisman tab is per variant.** Class-page lists are paged 12 at a time with a "»" button |
| icy-veins.com | Server-rendered | `fetch()` + `DOMParser`. The talisman section separates the worn setup (`Final setup ...`) from upgrade targets (`Chase Unique Charms:`, `Noteworthy Unique Charms:`, `Chase Seals:`, `Noteworthy Seals:`); take the heading each item sits under from the section structure, and mark option items `role: "alternative"`. The gear table has many layouts (S16 had about ten header variants across classes), so find columns by header text instead of position. Spiritborn guides split gear over two tables with the same row order. The talisman section is prose under an H2 or H3, and for spiritborn also a charm-slot table (see section 5) |
| mobalytics.gg | Full data in `window.__PRELOADED_STATE__` | Click "Show more" on the builds list until it is gone, then fetch each page's HTML and read the state (86 pages in about 5 minutes at one request per 1.5 s). `updatedAt` is a full timestamp; use it. Structured data is the most reliable source; prefer it whenever a site offers one. Rarity is not one field: the page shows mythic purple when the entity colour is `#cda1d8` or the slot's `modifiers.isMythic` is true, so compare a rendered page with the data before choosing fields. Flags such as `isMasterwork` exist on tempering stats too |

General points:

- Save the raw captured data (page text or JSON state) to disk before parsing. You can then fix a parser bug by re-parsing without scraping again. Maxroll's raw text was kept only in the page and lost. Raw captures are working files: keep them outside the repo and delete them once the data is verified and documented.
- Getting data out of the browser is the fragile step. Plan it before scraping:
  - Chrome allows one automatic download per site, then asks the user to allow more. The prompt is not visible to the agent and the download fails silently. Ask the user to allow downloads for the site, or use one export per site. After each download, check that the file exists on disk; a second export from maxroll.gg failed this way and was moved through `window.name` instead.
  - If one site is allowed and another is not, move the data through `window.name`: set it on the blocked site, navigate the same tab to the allowed site, and download there. `window.name` held 1.5 MB across the navigation. `window` variables are lost on navigation, so copy results to localStorage or export them before leaving the page.
  - A `fetch()` from the page to a local server hangs on Chrome's local network access prompt.
  - Tool output is cut off at about 1,000 characters for script results, and large page-text reads are refused, so data can't be returned through the tools. Keep script results to short summaries.
  - localStorage (about 5 MB per site) survives page loads and is the place to accumulate results on sites that need full navigations.
- Run long scrapes as an un-awaited async function that writes progress to a `window` variable, and poll it. A script call that runs longer than about 45 seconds times out, and a batch of tool calls longer than about 90 seconds is cut off.
- Scrape one page at a time with a pause of a second or more. No site blocked this in S16.
- Expect markers to need inference. For example, maxroll's masterwork (`↑`) and tempering (`⚒`) markers follow their affix in the page text. Note any inference in `PROCESS.md`.

## 9. Verify by re-scraping and comparing

A scrape that runs without errors can still be wrong. Every S16 error found later came from a parser that silently read less than the page showed. To verify a source:

1. Scrape again and save the raw capture first.
2. Convert with a script that reproduces the existing conventions, then diff it against the existing files by (`url`, `variant`, `item`, `slot`), ignoring `id`.
3. Make the converter match on a few known-good builds before trusting the diff. Most first differences are converter conventions (how a value range is split from an affix, for example), not data errors.
4. Group the remaining differences by field. A real error shows up as a pattern: one field, one build, or one page layout.
5. Check totals that should hold: every build has gear; every variant has a talisman or a reason not to; set piece counts fit the number of charm slots (six at most). Count the charms a variant holds, seal included, ignoring `role: "alternative"` records: more than six means option items were recorded as worn. This found five Icy Veins builds holding 8 or 9.
6. Compare what the page marks up with what was recorded, independently of the parser. For Icy Veins, listing every unique or mythic item link per gear table and per talisman section, next to the existing records, found the missing gear, the altered rarities and the dropped charms in one pass.
7. A guide can change between scrapes. Maxroll's `dateModified` shows which ones did; treat differences in those builds as updates, not errors.
8. Run the validator after each source, not only at the end.
9. Re-read the build list itself and compare its length with the repo. Maxroll's first scrape had 72 of the 82 guides on the list, and nothing in the data showed the gap.
10. When an item can appear twice in one variant in different roles (maxroll shows Fists of Fate as gloves and again in a charm slot), match each record to its own stat block, in page order, using each block once. Matching by name alone left 63 maxroll charm records without stats.
11. Check how the rendered page shows a value before trusting one data field for it. Mobalytics' entity colour marks only five items as mythic; the page also colours an item mythic when the variant's `isMythic` flag is set, which changed 520 records.

## 10. Report, don't silently fix

- In `README.md`, record every manual correction under "Manual corrections (s<season>)": what changed, how many records, and why. The next scrape must either repeat the fix or make it unnecessary.
- Don't drop, reclassify or move records based on what other sites say. Record what this site shows. If something looks wrong, list it in your report with file and line so a person can decide whether it's a scrape error to fix or a site error to accept.
- In `PROCESS.md`, record anything ambiguous that you resolved, with the rule you used. One question is still open: Mobalytics puts Annihilus in its seal slot, and the S16 data records it as `unique_charm`.
- End with a summary: build, variant and record counts per site; what was skipped; corrections made; and open questions.
