import { describe, expect, it } from 'vitest';
import { foldName } from '../db.js';
import { buildSeason, normalizeSlot, type SourceInput } from './season-db.js';

const T = '2026-12-10T00:00:00+00:00';

function build(source: string, name: string, extra: object = {}) {
  return {
    source,
    build: name,
    class: 'rogue',
    url: `https://${source}/${name}`,
    last_updated: T,
    variants: ['Starter', 'Endgame'],
    ...extra,
  };
}

function item(source: string, buildName: string, name: string, extra: object = {}) {
  return {
    source,
    build: buildName,
    class: 'rogue',
    url: `https://${source}/${buildName}`,
    last_updated: T,
    variant: 'Endgame',
    item: name,
    category: 'unique',
    slot: 'Helm',
    ...extra,
  };
}

const jsonl = (records: object[]) => records.map((r) => JSON.stringify(r)).join('\n') + '\n';

function input(source: string, builds: object[], items: object[]): SourceInput {
  return {
    source,
    buildsFile: `${source}/builds`,
    buildsText: jsonl(builds),
    itemsFile: `${source}/items`,
    itemsText: jsonl(items),
  };
}

describe('buildSeason', () => {
  it('normalizes builds, items and uses', () => {
    const { db, errors } = buildSeason(16, [
      input('b.gg', [build('b.gg', 'X', { tier: 'S' })], [item('b.gg', 'X', 'Helm A', { id: 7 })]),
      input(
        'a.gg',
        [build('a.gg', 'Y')],
        [
          item('a.gg', 'Y', 'Helm A', {
            variant: 'Endgame',
            stat_priority: [{ affix: 'Life', tempered: true, masterwork: false }],
          }),
          item('a.gg', 'Y', 'Charm B', { variant: 'Starter', category: 'set_charm', slot: 'Charm', piece_count: 3 }),
        ],
      ),
    ]);
    expect(errors).toEqual([]);
    expect(db).toEqual({
      season: 16,
      updated: T,
      sources: ['a.gg', 'b.gg'],
      builds: [
        { source: 0, name: 'Y', class: 'rogue', url: 'https://a.gg/Y', last_updated: T, variants: ['Starter', 'Endgame'] },
        {
          source: 1,
          name: 'X',
          class: 'rogue',
          url: 'https://b.gg/X',
          last_updated: T,
          variants: ['Starter', 'Endgame'],
          tier: 'S',
        },
      ],
      items: [
        { name: 'Charm B', category: 'set_charm' },
        { name: 'Helm A', category: 'unique' },
      ],
      uses: [
        { build: 0, item: 0, variant: 'Starter', category: 'set_charm', slot: 'Charm', piece_count: 3 },
        {
          build: 0,
          item: 1,
          variant: 'Endgame',
          category: 'unique',
          slot: 'Helm',
          stat_priority: [{ affix: 'Life', tempered: true }],
        },
        { build: 1, item: 1, variant: 'Endgame', category: 'unique', slot: 'Helm' },
      ],
    });
  });

  it('keeps mythic and charm on the use, and makes the item unique', () => {
    const { db, errors } = buildSeason(16, [
      input(
        'a.gg',
        [build('a.gg', 'X'), build('a.gg', 'Y'), build('a.gg', 'Z')],
        [
          item('a.gg', 'X', 'Crown', { category: 'mythic_unique' }),
          item('a.gg', 'Y', 'Crown', { category: 'unique', slot: 'Unique Charm' }),
          item('a.gg', 'Z', 'Crown', { category: 'unique_charm', slot: 'Charm' }),
        ],
      ),
      input('b.gg', [build('b.gg', 'X')], [item('b.gg', 'X', 'Crown')]),
    ]);
    expect(errors).toEqual([]);
    expect(db?.items).toEqual([{ name: 'Crown', category: 'unique' }]);
    expect(db?.uses.map((u) => u.category)).toEqual(['mythic_unique', 'unique_charm', 'unique_charm', 'unique']);
  });

  it('reports an item used as more than one item category', () => {
    const { errors } = buildSeason(16, [
      input(
        'a.gg',
        [build('a.gg', 'X')],
        [item('a.gg', 'X', 'Storm', { variant: 'Starter' }), item('a.gg', 'X', 'Storm', { category: 'set_charm', slot: 'Charm' })],
      ),
    ]);
    expect(errors).toEqual(['"Storm" is used as unique (a.gg/items:1) and set_charm (a.gg/items:2)']);
  });

  it('reports an item twice in one build variant, counting its charm form and (all variants)', () => {
    const { errors } = buildSeason(16, [
      input(
        'a.gg',
        [build('a.gg', 'X'), build('a.gg', 'Y')],
        [
          item('a.gg', 'X', 'Crown', { variant: 'Starter' }),
          item('a.gg', 'X', 'Crown'),
          item('a.gg', 'X', 'Crown', { category: 'unique_charm', slot: 'Charm' }),
          item('a.gg', 'Y', 'Torch', { variant: '(all variants)', category: 'unique_charm', slot: 'Charm' }),
          item('a.gg', 'Y', 'Torch', { variant: 'Starter' }),
        ],
      ),
    ]);
    expect(errors).toEqual([
      'a.gg/items:3: "Crown" (Charm, Endgame) is already in this build at a.gg/items:2 (Helm, Endgame)',
      'a.gg/items:5: "Torch" (Helm, Starter) is already in this build at a.gg/items:4 (Charm, (all variants))',
    ]);
  });

  it('allows a duplicate when either record is an alternative', () => {
    const { errors } = buildSeason(16, [
      input(
        'a.gg',
        [build('a.gg', 'X')],
        [
          item('a.gg', 'X', 'Blade', { slot: 'Dual-Wielded Weapon Slot #2', role: 'alternative' }),
          item('a.gg', 'X', 'Blade', { category: 'unique_charm', slot: 'Charm' }),
          item('a.gg', 'X', 'Blade', { slot: 'Ring', role: 'alternative' }),
        ],
      ),
    ]);
    expect(errors).toEqual([]);
  });

  it('flags a duplicate listed as a source error instead of failing', () => {
    const records = [item('a.gg', 'X', 'Ring A', { slot: 'Ring 1' }), item('a.gg', 'X', 'Ring A', { slot: 'Charm' })];
    const sourceErrors = (list: object[]) => ({ sourceErrorsFile: 'a.gg/errors', sourceErrorsText: JSON.stringify(list) });
    const known = { url: 'https://a.gg/X', variant: 'Endgame', item: 'Ring A', note: 'listed twice on the site' };
    const { db, errors, warnings } = buildSeason(16, [
      { ...input('a.gg', [build('a.gg', 'X')], records), ...sourceErrors([known]) },
    ]);
    expect(errors).toEqual([]);
    expect(db?.uses).toHaveLength(2);
    expect(warnings).toEqual([
      'source error: a.gg/items:2: "Ring A" (Charm, Endgame) is already in this build at a.gg/items:1 (Ring, Endgame); listed twice on the site',
    ]);
    const unused = buildSeason(16, [{ ...input('a.gg', [build('a.gg', 'X')], records.slice(0, 1)), ...sourceErrors([known]) }]);
    expect(unused.warnings).toEqual(['a.gg/errors[0]: matches no duplicate; remove it if the source was fixed']);
    const bad = buildSeason(16, [{ ...input('a.gg', [build('a.gg', 'X')], records), ...sourceErrors([{ url: 'x' }]) }]);
    expect(bad.errors).toContain('a.gg/errors[0]: missing field "note"');
  });

  it('applies aliases and reports near-duplicate names', () => {
    const sources = [
      input(
        'a.gg',
        [build('a.gg', 'X')],
        [item('a.gg', 'X', 'Mjölnic Ryng'), item('a.gg', 'X', 'Mjolnic Ryng', { variant: 'Starter' })],
      ),
    ];
    expect(buildSeason(16, sources).errors[0]).toContain('differ only in case or punctuation');
    const { db, errors, warnings } = buildSeason(16, sources, { 'Mjolnic Ryng': 'Mjölnic Ryng', Unused: 'Mjölnic Ryng' });
    expect(errors).toEqual([]);
    expect(db?.items).toEqual([{ name: 'Mjölnic Ryng', category: 'unique' }]);
    expect(warnings).toEqual(['alias "Unused" matches no item']);
  });

  it('reports invalid records with file and line', () => {
    const { db, errors } = buildSeason(16, [
      input(
        'a.gg',
        [build('a.gg', 'X'), build('a.gg', 'X'), build('b.gg', 'Z'), { ...build('a.gg', 'W'), class: 'unknown' }],
        [
          item('a.gg', 'X', 'I1', { variant: 'Pushing' }),
          item('a.gg', 'X', 'I2', { colour: 'red' }),
          item('a.gg', 'Q', 'I3'),
          item('a.gg', 'X', 'I4', { class: 'druid' }),
          item('a.gg', 'X', 'I5', { stat_priority: [{ affix: '' }] }),
          item('a.gg', 'X', 'I6', { variant: '(all variants)' }),
        ],
      ),
    ]);
    expect(db).toBeUndefined();
    expect(errors).toEqual([
      'a.gg/builds:2: duplicate build url https://a.gg/X',
      'a.gg/builds:3: source "b.gg" does not match folder "a.gg"',
      'a.gg/builds:4: "class" is not a valid class: "unknown"',
      'a.gg/items:1: variant "Pushing" is not in its build\'s variants',
      'a.gg/items:2: unknown field "colour"',
      'a.gg/items:3: no build with url https://a.gg/Q',
      'a.gg/items:4: class "druid" differs from its build ("rogue")',
      'a.gg/items:5 stat_priority[0]: "affix" is not a valid string: ""',
    ]);
  });
});

describe('foldName', () => {
  it('ignores case, accents and punctuation', () => {
    expect(foldName('Mjölnic Ryng')).toBe(foldName('mjolnic-ryng'));
    expect(foldName("Hangman's Hand")).toBe('hangmanshand');
  });
});

describe('normalizeSlot', () => {
  it.each([
    ['barbarian', 'Main Hand', 'Main Hand', 'Dual-Wield Weapon 1'],
    ['barbarian', 'Sword', 'Offhand', 'Dual-Wield Weapon 2'],
    ['barbarian', 'Polearm', 'Slicing Weapon', 'Slashing Weapon'],
    ['barbarian', 'Two-Handed Bludgeoning', undefined, 'Bludgeoning Weapon'],
    ['rogue', 'Dual-Wielded Weapon Slot #2', undefined, 'Dual-Wield Weapon 2'],
    ['rogue', 'Bow', 'Ranged Weapon', 'Ranged Weapon'],
    ['druid', 'Totem', 'Offhand', 'Offhand'],
    ['sorcerer', 'Wand or Sword', undefined, 'Weapon'],
    ['necromancer', 'Two-Handed Scythe', 'Mainhand', 'Weapon'],
    ['paladin', 'Ring 2', 'Ring 2', 'Ring'],
    ['warlock', 'Season 12 Charm 3', undefined, 'Charm'],
    ['warlock', 'Season 12 Seal', undefined, 'Seal'],
    ['sorcerer', 'Chest', undefined, 'Chest Armor'],
    ['spiritborn', 'Shield', undefined, undefined],
    ['sorcerer', 'Bow', undefined, undefined],
    ['sorcerer', 'Belt', undefined, undefined],
  ] as const)('%s %s (%s) -> %s', (cls, slot, statSlot, expected) => {
    expect(normalizeSlot(cls, slot, statSlot)).toBe(expected);
  });
});
