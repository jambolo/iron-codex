// Season database schema, shared by the build-db tool and the website.

// Variant name of a use that belongs to every variant of its build.
export const ALL_VARIANTS = '(all variants)';

// Name key used to detect spelling variants of one item across sources, and to search by name.
export const foldName = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

export const CLASSES = ['barbarian', 'druid', 'necromancer', 'paladin', 'rogue', 'sorcerer', 'spiritborn', 'warlock'] as const;
export type ClassName = (typeof CLASSES)[number];

// Category of an item use, as the source gives it. Mythic is a property a unique item can have, so
// mythic_unique is a unique with that property. unique_charm is a unique made into a charm, under the same name.
export const CATEGORIES = ['mythic_unique', 'unique', 'unique_charm', 'set_charm', 'mythic_seal'] as const;
export type Category = (typeof CATEGORIES)[number];

// Category of an item itself: mythic_unique and unique_charm uses are of unique items.
export const ITEM_CATEGORIES = ['unique', 'set_charm', 'mythic_seal'] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const SLOTS = [
  'Helm',
  'Chest Armor',
  'Gloves',
  'Pants',
  'Boots',
  'Amulet',
  'Ring',
  'Weapon',
  'Offhand',
  'Bludgeoning Weapon',
  'Slashing Weapon',
  'Dual-Wield Weapon 1',
  'Dual-Wield Weapon 2',
  'Ranged Weapon',
  'Charm',
  'Seal',
] as const;
export type Slot = (typeof SLOTS)[number];

// Weapon slots each class has; every class also has the armor, jewelry and talisman slots.
export const WEAPON_SLOTS: Record<ClassName, readonly Slot[]> = {
  barbarian: ['Bludgeoning Weapon', 'Slashing Weapon', 'Dual-Wield Weapon 1', 'Dual-Wield Weapon 2'],
  druid: ['Weapon', 'Offhand'],
  necromancer: ['Weapon', 'Offhand'],
  paladin: ['Weapon', 'Offhand'],
  rogue: ['Dual-Wield Weapon 1', 'Dual-Wield Weapon 2', 'Ranged Weapon'],
  sorcerer: ['Weapon', 'Offhand'],
  spiritborn: ['Weapon'],
  warlock: ['Weapon', 'Offhand'],
};

export interface Stat {
  affix: string;
  affix_id?: string;
  range?: string;
  tier?: number;
  tempering?: string;
  masterwork?: true;
  tempered?: true;
  greater_affix?: true;
  item_specific?: true;
}

export interface Build {
  source: number;
  name: string;
  class: ClassName;
  url: string;
  last_updated: string;
  variants: string[];
  tier?: string;
  author?: string;
  author_label?: string;
  tags?: string[];
}

export interface Item {
  name: string;
  category: ItemCategory;
}

export interface Use {
  build: number;
  item: number;
  variant: string;
  category: Category;
  slot: Slot;
  stat_priority?: Stat[];
  aspect?: string;
  role?: string;
  piece_count?: number;
  sockets?: string[];
  transfigure?: string[];
  implicit_stats?: string[];
}

export interface SeasonDb {
  season: number;
  updated: string;
  sources: string[];
  builds: Build[];
  items: Item[];
  uses: Use[];
}

export interface SeasonEntry {
  id: number;
  file: string;
  updated: string;
}

export interface SeasonIndex {
  current: number;
  seasons: SeasonEntry[];
}
