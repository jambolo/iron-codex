// Item-to-build queries over a season database, shared by the website and the CLI tools.

import {
  ALL_VARIANTS,
  CLASSES,
  foldName,
  type Build,
  type ClassName,
  type Item,
  type ItemCategory,
  type SeasonDb,
  type Use,
} from './db.js';

/** One build that uses an item, with every use of that item in the build. */
export interface BuildUses {
  /** Index into the season's `builds` */
  index: number;
  build: Build;
  /** Source site name, resolved from the build's `source` index */
  source: string;
  uses: Use[];
}

/** Every build that uses one item. */
export interface ItemUses {
  /** Index into the season's `items` */
  index: number;
  item: Item;
  /** Builds in season order: by source, class, name */
  builds: BuildUses[];
  /** Total uses, which exceeds `builds.length` when a build uses the item in several variants or slots */
  useCount: number;
}

/** Narrows a query to some classes and sources. An empty or absent list means every one of them. */
export interface Filter {
  classes?: readonly ClassName[];
  sources?: readonly string[];
}

const set = <T>(values: readonly T[] | undefined): Set<T> | undefined =>
  values && values.length > 0 ? new Set(values) : undefined;

/**
 * Items whose name matches `text`, ignoring case, accents and punctuation: exact matches first, then
 * names that start with it, then names that contain it, each in the season's name order. Empty text
 * matches every item.
 */
export function searchItems(db: SeasonDb, text: string): number[] {
  const query = foldName(text);
  if (query === '') return db.items.map((_, i) => i);
  const exact: number[] = [];
  const prefix: number[] = [];
  const rest: number[] = [];
  db.items.forEach((item, i) => {
    const name = foldName(item.name);
    if (name === query) exact.push(i);
    else if (name.startsWith(query)) prefix.push(i);
    else if (name.includes(query)) rest.push(i);
  });
  return [...exact, ...prefix, ...rest];
}

/** True if the item's name matches `text` exactly, ignoring case, accents and punctuation. */
export const isExactMatch = (item: Item, text: string): boolean => foldName(item.name) === foldName(text);

/** Every build that uses the item at `index`, narrowed by `filter`. */
export function itemUses(db: SeasonDb, index: number, filter: Filter = {}): ItemUses {
  const item = db.items[index];
  if (!item) throw new RangeError(`no item with index ${index}`);
  const classes = set(filter.classes);
  const sources = set(filter.sources);
  const byBuild = new Map<number, BuildUses>();
  let useCount = 0;
  for (const use of db.uses) {
    if (use.item !== index) continue;
    const build = db.builds[use.build];
    if (!build) continue;
    const source = db.sources[build.source] ?? '';
    if (classes && !classes.has(build.class)) continue;
    if (sources && !sources.has(source)) continue;
    useCount++;
    let entry = byBuild.get(use.build);
    if (!entry) {
      entry = { index: use.build, build, source, uses: [] };
      byBuild.set(use.build, entry);
    }
    entry.uses.push(use);
  }
  return { index, item, builds: [...byBuild.values()], useCount };
}

/** How many builds use each item, most used first, then by name. Narrowed by `filter`. */
export function itemCounts(db: SeasonDb, filter: Filter = {}): { index: number; item: Item; builds: number }[] {
  const classes = set(filter.classes);
  const sources = set(filter.sources);
  const builds = db.items.map(() => new Set<number>());
  for (const use of db.uses) {
    const build = db.builds[use.build];
    if (!build) continue;
    if (classes && !classes.has(build.class)) continue;
    if (sources && !sources.has(db.sources[build.source] ?? '')) continue;
    builds[use.item]?.add(use.build);
  }
  return db.items
    .map((item, index) => ({ index, item, builds: builds[index]?.size ?? 0 }))
    .filter((c) => c.builds > 0)
    .sort((a, b) => b.builds - a.builds || (a.item.name < b.item.name ? -1 : a.item.name > b.item.name ? 1 : 0));
}

/** Builds grouped by class, in class order. Classes with no build are left out. */
export function groupByClass(builds: readonly BuildUses[]): { class: ClassName; builds: BuildUses[] }[] {
  return CLASSES.map((cls) => ({ class: cls, builds: builds.filter((b) => b.build.class === cls) })).filter(
    (g) => g.builds.length > 0,
  );
}

/** The build's variants that use the item, in the build's variant order. */
export function usedVariants(entry: BuildUses): string[] {
  if (entry.uses.some((u) => u.variant === ALL_VARIANTS)) return [...entry.build.variants];
  const used = new Set(entry.uses.map((u) => u.variant));
  return entry.build.variants.filter((v) => used.has(v));
}

/** Short text for which variants use the item, e.g. "all 4 variants" or "Starter, Endgame". */
export function variantSummary(entry: BuildUses): string {
  const used = usedVariants(entry);
  const total = entry.build.variants.length;
  if (used.length === 0) return 'no variant';
  if (total > 1 && used.length === total) return `all ${total} variants`;
  return used.join(', ');
}

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  unique: 'unique',
  set_charm: 'set charm',
  mythic_seal: 'mythic seal',
};

/** The item category as a reader sees it, e.g. "mythic seal". */
export const categoryLabel = (category: ItemCategory): string => CATEGORY_LABELS[category];

/** The CSS class that colors an item of this category; see `src/styles/theme.css`. */
export const categoryClass = (category: ItemCategory): string => (category === 'mythic_seal' ? 'ic-seal' : 'ic-unique');

/** Slot and how the item is worn there, e.g. "Pants", "Charm (3-piece set)", "Helm (mythic)". */
export function useLabel(use: Use): string {
  const notes: string[] = [];
  if (use.category === 'mythic_unique') notes.push('mythic');
  if (use.category === 'set_charm') notes.push(use.piece_count ? `${use.piece_count}-piece set` : 'set');
  if (use.role && use.role !== 'primary') notes.push(use.role);
  return notes.length > 0 ? `${use.slot} (${notes.join(', ')})` : use.slot;
}

/** The slots an item is used in within one build, each listed once, in use order. */
export function slotSummary(entry: BuildUses): string {
  const labels = entry.uses.map(useLabel);
  return [...new Set(labels)].join(', ');
}
