import { describe, expect, it } from 'vitest';
import { ALL_VARIANTS, type SeasonDb, type Use } from './db.js';
import {
  categoryLabel,
  groupByClass,
  isExactMatch,
  itemCounts,
  itemUses,
  searchItems,
  slotSummary,
  useLabel,
  usedVariants,
  variantSummary,
} from './query.js';

const T = '2026-12-10T00:00:00+00:00';

const use = (build: number, item: number, variant: string, extra: Partial<Use> = {}): Use => ({
  build,
  item,
  variant,
  category: 'unique',
  slot: 'Helm',
  ...extra,
});

// Two sources, four builds, four items.
const db: SeasonDb = {
  season: 16,
  updated: T,
  sources: ['a.gg', 'b.gg'],
  builds: [
    { source: 0, name: 'Bash', class: 'barbarian', url: 'https://a.gg/bash', last_updated: T, variants: ['Starter', 'Endgame'] },
    { source: 0, name: 'Blight', class: 'necromancer', url: 'https://a.gg/blight', last_updated: T, variants: ['Default'] },
    { source: 1, name: 'Whirlwind', class: 'barbarian', url: 'https://b.gg/ww', last_updated: T, variants: ['Endgame'] },
    { source: 1, name: 'Fireball', class: 'sorcerer', url: 'https://b.gg/fb', last_updated: T, variants: ['A', 'B', 'C'] },
  ],
  items: [
    { name: 'Harlequin Crest', category: 'unique' },
    { name: 'Mjölnic Ryng', category: 'unique' },
    { name: 'the Crucible', category: 'set_charm' },
    { name: 'Seal of the Diamond Mind', category: 'mythic_seal' },
  ],
  uses: [
    use(0, 0, 'Starter'),
    use(0, 0, 'Endgame', { category: 'mythic_unique' }),
    use(0, 2, 'Endgame', { category: 'set_charm', slot: 'Charm', piece_count: 3 }),
    use(1, 0, 'Default', { category: 'mythic_unique', role: 'optional' }),
    use(2, 0, 'Endgame'),
    use(3, 1, ALL_VARIANTS, { slot: 'Ring' }),
    use(3, 3, 'B', { category: 'mythic_seal', slot: 'Seal' }),
  ],
};

describe('searchItems', () => {
  it('matches ignoring case, accents and punctuation', () => {
    expect(searchItems(db, 'mjolnic ryng')).toEqual([1]);
    expect(searchItems(db, 'MJÖLNIC-RYNG')).toEqual([1]);
  });

  it('matches part of a name', () => {
    expect(searchItems(db, 'crucible')).toEqual([2]);
  });

  it('puts exact matches first, then prefixes, then the rest', () => {
    const long: SeasonDb = {
      ...db,
      items: [{ name: 'Seal' }, { name: 'Sealed Fate' }, { name: 'Broken Seal' }].map((i) => ({ ...i, category: 'unique' })),
    };
    expect(searchItems(long, 'seal')).toEqual([0, 1, 2]);
  });

  it('returns every item for empty text', () => {
    expect(searchItems(db, '  ')).toEqual([0, 1, 2, 3]);
  });

  it('returns nothing when no name matches', () => {
    expect(searchItems(db, 'tibault')).toEqual([]);
  });
});

describe('isExactMatch', () => {
  it('ignores case, accents and punctuation', () => {
    expect(isExactMatch(db.items[1]!, 'mjolnic ryng')).toBe(true);
    expect(isExactMatch(db.items[1]!, 'mjolnic')).toBe(false);
  });
});

describe('itemUses', () => {
  it('groups every use of an item by build, in season order', () => {
    const result = itemUses(db, 0);
    expect(result.item.name).toBe('Harlequin Crest');
    expect(result.useCount).toBe(4);
    expect(result.builds.map((b) => b.build.name)).toEqual(['Bash', 'Blight', 'Whirlwind']);
    expect(result.builds.map((b) => b.source)).toEqual(['a.gg', 'a.gg', 'b.gg']);
    expect(result.builds[0]!.uses).toHaveLength(2);
  });

  it('narrows by class and by source', () => {
    expect(itemUses(db, 0, { classes: ['barbarian'] }).builds.map((b) => b.build.name)).toEqual(['Bash', 'Whirlwind']);
    expect(itemUses(db, 0, { sources: ['b.gg'] }).builds.map((b) => b.build.name)).toEqual(['Whirlwind']);
    expect(itemUses(db, 0, { classes: ['barbarian'], sources: ['b.gg'] }).useCount).toBe(1);
  });

  it('treats an empty filter list as no filter', () => {
    expect(itemUses(db, 0, { classes: [], sources: [] }).builds).toHaveLength(3);
  });

  it('reports an item no build uses', () => {
    const result = itemUses({ ...db, uses: [] }, 0);
    expect(result.builds).toEqual([]);
    expect(result.useCount).toBe(0);
  });

  it('rejects an index that is not an item', () => {
    expect(() => itemUses(db, 99)).toThrow(RangeError);
  });
});

describe('itemCounts', () => {
  it('counts builds per item, most used first, and leaves out unused items', () => {
    expect(itemCounts(db).map((c) => [c.item.name, c.builds])).toEqual([
      ['Harlequin Crest', 3],
      ['Mjölnic Ryng', 1],
      ['Seal of the Diamond Mind', 1],
      ['the Crucible', 1],
    ]);
  });

  it('counts a build once however many times it uses the item', () => {
    expect(itemCounts(db, { classes: ['barbarian'] }).find((c) => c.index === 0)?.builds).toBe(2);
  });

  it('narrows by source', () => {
    expect(itemCounts(db, { sources: ['a.gg'] }).map((c) => c.item.name)).toEqual(['Harlequin Crest', 'the Crucible']);
  });
});

describe('groupByClass', () => {
  it('groups in class order and leaves out empty classes', () => {
    const groups = groupByClass(itemUses(db, 0).builds);
    expect(groups.map((g) => [g.class, g.builds.length])).toEqual([
      ['barbarian', 2],
      ['necromancer', 1],
    ]);
  });
});

describe('variants', () => {
  it('lists the variants that use the item, in the build order', () => {
    const bash = itemUses(db, 0).builds[0]!;
    expect(usedVariants(bash)).toEqual(['Starter', 'Endgame']);
    expect(variantSummary(bash)).toBe('all 2 variants');
  });

  it('counts "(all variants)" as every variant of the build', () => {
    const fireball = itemUses(db, 1).builds[0]!;
    expect(usedVariants(fireball)).toEqual(['A', 'B', 'C']);
    expect(variantSummary(fireball)).toBe('all 3 variants');
  });

  it('names the variants when only some use the item', () => {
    expect(variantSummary(itemUses(db, 3).builds[0]!)).toBe('B');
  });

  it('names the variant of a single-variant build', () => {
    expect(variantSummary(itemUses(db, 0).builds[1]!)).toBe('Default');
  });
});

describe('labels', () => {
  it('names the item category', () => {
    expect(categoryLabel('unique')).toBe('unique');
    expect(categoryLabel('mythic_seal')).toBe('mythic seal');
  });

  it('notes how the item is worn in the slot', () => {
    expect(useLabel(use(0, 0, 'Starter'))).toBe('Helm');
    expect(useLabel(use(0, 0, 'Starter', { category: 'mythic_unique' }))).toBe('Helm (mythic)');
    expect(useLabel(use(0, 0, 'Starter', { category: 'set_charm', slot: 'Charm', piece_count: 2 }))).toBe('Charm (2-piece set)');
    expect(useLabel(use(0, 0, 'Starter', { category: 'set_charm', slot: 'Charm' }))).toBe('Charm (set)');
    expect(useLabel(use(0, 0, 'Starter', { role: 'alternative' }))).toBe('Helm (alternative)');
    expect(useLabel(use(0, 0, 'Starter', { role: 'primary' }))).toBe('Helm');
  });

  it('lists each slot of a build once', () => {
    expect(slotSummary(itemUses(db, 0).builds[0]!)).toBe('Helm, Helm (mythic)');
    expect(slotSummary(itemUses(db, 0).builds[1]!)).toBe('Helm (mythic, optional)');
  });
});
