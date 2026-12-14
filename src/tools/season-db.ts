import {
  CATEGORIES,
  CLASSES,
  WEAPON_SLOTS,
  type Build,
  type Category,
  type ClassName,
  type Item,
  type ItemCategory,
  type SeasonDb,
  type Slot,
  type Stat,
  type Use,
} from '../db.js';

export interface SourceInput {
  source: string;
  buildsFile: string;
  buildsText: string;
  itemsFile: string;
  itemsText: string;
  // Optional: confirmed errors in the source site's own data, accepted with a warning
  sourceErrorsFile?: string;
  sourceErrorsText?: string;
}

export interface SeasonResult {
  db?: SeasonDb;
  errors: string[];
  warnings: string[];
}

export const ALL_VARIANTS = '(all variants)';

type Kind = 'string' | 'int' | 'flag' | 'strings' | 'stats' | 'class' | 'category' | 'date';
type Spec = Record<string, { kind: Kind; required?: true }>;
type Rec = Record<string, unknown>;

const BUILD_SPEC: Spec = {
  source: { kind: 'string', required: true },
  build: { kind: 'string', required: true },
  class: { kind: 'class', required: true },
  url: { kind: 'string', required: true },
  last_updated: { kind: 'date', required: true },
  variants: { kind: 'strings', required: true },
  tier: { kind: 'string' },
  author: { kind: 'string' },
  author_label: { kind: 'string' },
  tags: { kind: 'strings' },
};

const ITEM_SPEC: Spec = {
  id: { kind: 'int' },
  source: { kind: 'string', required: true },
  build: { kind: 'string', required: true },
  class: { kind: 'class', required: true },
  url: { kind: 'string', required: true },
  last_updated: { kind: 'date', required: true },
  variant: { kind: 'string', required: true },
  item: { kind: 'string', required: true },
  category: { kind: 'category', required: true },
  slot: { kind: 'string', required: true },
  stat_slot: { kind: 'string' },
  stat_priority: { kind: 'stats' },
  aspect: { kind: 'string' },
  role: { kind: 'string' },
  piece_count: { kind: 'int' },
  sockets: { kind: 'strings' },
  transfigure: { kind: 'strings' },
  implicit_stats: { kind: 'strings' },
};

const STAT_SPEC: Spec = {
  affix: { kind: 'string', required: true },
  affix_id: { kind: 'string' },
  range: { kind: 'string' },
  tier: { kind: 'int' },
  tempering: { kind: 'string' },
  masterwork: { kind: 'flag' },
  tempered: { kind: 'flag' },
  greater_affix: { kind: 'flag' },
  item_specific: { kind: 'flag' },
};

const SOURCE_ERROR_SPEC: Spec = {
  url: { kind: 'string', required: true },
  variant: { kind: 'string', required: true },
  item: { kind: 'string', required: true },
  note: { kind: 'string', required: true },
};

const DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+00:00$/;

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);

function checkValue(v: unknown, kind: Kind, where: string, errors: string[]): boolean {
  switch (kind) {
    case 'string':
      return typeof v === 'string' && v.trim() !== '';
    case 'int':
      return Number.isInteger(v);
    case 'flag':
      return typeof v === 'boolean';
    case 'strings':
      return Array.isArray(v) && v.every((s) => typeof s === 'string');
    case 'class':
      return (CLASSES as readonly unknown[]).includes(v);
    case 'category':
      return (CATEGORIES as readonly unknown[]).includes(v);
    case 'date':
      return typeof v === 'string' && DATE.test(v);
    case 'stats':
      return Array.isArray(v) && v.every((s, i) => checkRecord(s, STAT_SPEC, `${where}[${i}]`, errors));
  }
}

function checkRecord(rec: unknown, spec: Spec, where: string, errors: string[]): rec is Rec {
  if (!isRec(rec)) {
    errors.push(`${where}: not a JSON object`);
    return false;
  }
  const before = errors.length;
  for (const key of Object.keys(rec)) {
    if (!(key in spec)) errors.push(`${where}: unknown field "${key}"`);
  }
  for (const [key, { kind, required }] of Object.entries(spec)) {
    const v = rec[key];
    if (v === undefined) {
      if (required) errors.push(`${where}: missing field "${key}"`);
    } else {
      const n = errors.length;
      if (!checkValue(v, kind, `${where} ${key}`, errors) && errors.length === n) {
        errors.push(`${where}: "${key}" is not a valid ${kind}: ${JSON.stringify(v)}`);
      }
    }
  }
  return errors.length === before;
}

function parseLines(text: string, file: string, errors: string[]): { where: string; value: unknown }[] {
  const out: { where: string; value: unknown }[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (line.trim() === '') return;
    const where = `${file}:${i + 1}`;
    try {
      out.push({ where, value: JSON.parse(line) });
    } catch {
      errors.push(`${where}: invalid JSON`);
    }
  });
  return out;
}

// Name key used to detect spelling variants of one item across sources.
export const foldName = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

function stat(s: Rec): Stat {
  const out: Stat = { affix: s.affix as string };
  for (const key of ['affix_id', 'range', 'tier', 'tempering'] as const) {
    if (s[key] !== undefined) Object.assign(out, { [key]: s[key] });
  }
  for (const key of ['masterwork', 'tempered', 'greater_affix', 'item_specific'] as const) {
    if (s[key] === true) out[key] = true;
  }
  return out;
}

const USE_OPTIONAL = ['stat_priority', 'aspect', 'role', 'piece_count', 'sockets', 'transfigure', 'implicit_stats'] as const;

const ARMOR_SLOTS: [RegExp, Slot][] = [
  [/^helm$/i, 'Helm'],
  [/^chest( armor)?$/i, 'Chest Armor'],
  [/^gloves$/i, 'Gloves'],
  [/^pants$/i, 'Pants'],
  [/^boots$/i, 'Boots'],
  [/^amulet$/i, 'Amulet'],
  [/^ring( \d)?$/i, 'Ring'],
  [/charm/i, 'Charm'],
  [/seal$/i, 'Seal'],
];

const WEAPON_POSITIONS: [RegExp, Slot | 'main' | 'off'][] = [
  [/bludgeon/i, 'Bludgeoning Weapon'],
  [/slashing|slicing/i, 'Slashing Weapon'],
  [/ranged|\bbow\b/i, 'Ranged Weapon'],
  [/dual.?wield.*(#|\b)1\b/i, 'Dual-Wield Weapon 1'],
  [/dual.?wield.*(#|\b)2\b/i, 'Dual-Wield Weapon 2'],
  [/off-?hand|shield|totem|focus/i, 'off'],
  [/main ?hand|weapon|axe|mace|sword|staff|dagger|wand|scythe|flail|polearm/i, 'main'],
];

// Maps a source's slot (and stat-priority slot) to the class's slot, or undefined if unknown.
export function normalizeSlot(cls: ClassName, slot: string, statSlot = ''): Slot | undefined {
  for (const [re, out] of ARMOR_SLOTS) if (re.test(slot)) return out;
  const text = `${slot} | ${statSlot}`;
  const pos = WEAPON_POSITIONS.find(([re]) => re.test(text))?.[1];
  if (pos === undefined) return undefined;
  const dualWield = cls === 'barbarian' || cls === 'rogue';
  const out: Slot =
    pos === 'main'
      ? dualWield
        ? 'Dual-Wield Weapon 1'
        : 'Weapon'
      : pos === 'off'
        ? dualWield
          ? 'Dual-Wield Weapon 2'
          : 'Offhand'
        : pos;
  return WEAPON_SLOTS[cls].includes(out) ? out : undefined;
}

const BUILD_OPTIONAL = ['tier', 'author', 'author_label', 'tags'] as const;

export const itemCategory = (category: Category): ItemCategory =>
  category === 'mythic_unique' || category === 'unique_charm' ? 'unique' : category;

// A unique or mythic unique item in a charm slot is used as a unique charm.
export const useCategory = (category: Category, slot: Slot): Category =>
  slot === 'Charm' && (category === 'unique' || category === 'mythic_unique') ? 'unique_charm' : category;

export function buildSeason(season: number, inputs: SourceInput[], aliases: Record<string, string> = {}): SeasonResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const [from, to] of Object.entries(aliases)) {
    if (to in aliases) errors.push(`aliases: "${from}" maps to "${to}", which is itself an alias`);
  }
  const usedAliases = new Set<string>();
  const canonical = (name: string): string => {
    const n = name.trim();
    const to = aliases[n];
    if (to === undefined) return n;
    usedAliases.add(n);
    return to;
  };

  const sorted = [...inputs].sort((a, b) => (a.source < b.source ? -1 : 1));
  const sources = sorted.map((s) => s.source);
  const builds = new Map<string, { rec: Rec; source: number }>();
  const rawUses: { buildKey: string; item: string; slot: Slot; category: Category; rec: Rec; where: string }[] = [];

  // Accepted source errors, by source, url, variant and item
  const sourceErrors = new Map<string, { note: string; where: string; used: boolean }>();
  const sourceErrorKey = (source: string, url: string, variant: string, item: string) => [source, url, variant, item].join('\n');

  sorted.forEach((input, sourceIdx) => {
    if (input.sourceErrorsText !== undefined) {
      const file = input.sourceErrorsFile ?? `${input.source} source errors`;
      let list: unknown;
      try {
        list = JSON.parse(input.sourceErrorsText);
      } catch {
        errors.push(`${file}: invalid JSON`);
      }
      if (list !== undefined && !Array.isArray(list)) errors.push(`${file}: must be a JSON array`);
      if (Array.isArray(list)) {
        list.forEach((e, i) => {
          const where = `${file}[${i}]`;
          if (!checkRecord(e, SOURCE_ERROR_SPEC, where, errors)) return;
          const key = sourceErrorKey(input.source, e.url as string, e.variant as string, canonical(e.item as string));
          sourceErrors.set(key, { note: e.note as string, where, used: false });
        });
      }
    }
    for (const { where, value } of parseLines(input.buildsText, input.buildsFile, errors)) {
      if (!checkRecord(value, BUILD_SPEC, where, errors)) continue;
      if (value.source !== input.source) {
        errors.push(`${where}: source "${String(value.source)}" does not match folder "${input.source}"`);
        continue;
      }
      const key = `${input.source}\n${String(value.url)}`;
      if (builds.has(key)) errors.push(`${where}: duplicate build url ${String(value.url)}`);
      else builds.set(key, { rec: value, source: sourceIdx });
    }
    for (const { where, value } of parseLines(input.itemsText, input.itemsFile, errors)) {
      if (!checkRecord(value, ITEM_SPEC, where, errors)) continue;
      if (value.source !== input.source) {
        errors.push(`${where}: source "${String(value.source)}" does not match folder "${input.source}"`);
        continue;
      }
      const buildKey = `${input.source}\n${String(value.url)}`;
      const build = builds.get(buildKey)?.rec;
      if (!build) {
        errors.push(`${where}: no build with url ${String(value.url)}`);
        continue;
      }
      for (const key of ['build', 'class', 'last_updated'] as const) {
        if (value[key] !== build[key]) {
          errors.push(`${where}: ${key} ${JSON.stringify(value[key])} differs from its build (${JSON.stringify(build[key])})`);
        }
      }
      const variant = value.variant as string;
      if (variant !== ALL_VARIANTS && !(build.variants as string[]).includes(variant)) {
        errors.push(`${where}: variant "${variant}" is not in its build's variants`);
      }
      const slot = normalizeSlot(value.class as ClassName, value.slot as string, value.stat_slot as string | undefined);
      if (!slot) {
        errors.push(
          `${where}: unknown ${String(value.class)} slot "${String(value.slot)}" (stat_slot "${String(value.stat_slot ?? '')}")`,
        );
        continue;
      }
      const category = useCategory(value.category as Category, slot);
      rawUses.push({ buildKey, item: canonical(value.item as string), slot, category, rec: value, where });
    }
  });

  const byFold = new Map<string, Set<string>>();
  for (const u of rawUses) {
    const fold = foldName(u.item);
    if (!byFold.has(fold)) byFold.set(fold, new Set());
    byFold.get(fold)!.add(u.item);
  }
  for (const names of byFold.values()) {
    if (names.size > 1) {
      errors.push(`item names differ only in case or punctuation: ${[...names].map((n) => `"${n}"`).join(', ')}; add aliases`);
    }
  }
  for (const from of Object.keys(aliases)) {
    if (!usedAliases.has(from)) warnings.push(`alias "${from}" matches no item`);
  }

  // A build variant has at most one of each item, counting its charm form; "(all variants)" is in every variant.
  // A duplicate is allowed when either record is an alternative, and flagged when listed as a source error.
  const perBuildItem = new Map<string, (typeof rawUses)[number][]>();
  for (const u of rawUses) {
    const key = `${u.buildKey}\n${u.item}`;
    if (!perBuildItem.has(key)) perBuildItem.set(key, []);
    perBuildItem.get(key)!.push(u);
  }
  for (const group of perBuildItem.values()) {
    group.forEach((b, j) => {
      if (b.rec.role === 'alternative') return;
      const a = group
        .slice(0, j)
        .find(
          (x) =>
            x.rec.role !== 'alternative' &&
            (x.rec.variant === b.rec.variant || x.rec.variant === ALL_VARIANTS || b.rec.variant === ALL_VARIANTS),
        );
      if (!a) return;
      const msg = `${b.where}: "${b.item}" (${b.slot}, ${String(b.rec.variant)}) is already in this build at ${a.where} (${a.slot}, ${String(a.rec.variant)})`;
      const [source, url] = b.buildKey.split('\n') as [string, string];
      const known = [b.rec.variant, a.rec.variant]
        .map((v) => sourceErrors.get(sourceErrorKey(source, url, v as string, b.item)))
        .find(Boolean);
      if (known) {
        known.used = true;
        warnings.push(`source error: ${msg}; ${known.note}`);
      } else {
        errors.push(msg);
      }
    });
  }

  for (const e of sourceErrors.values()) {
    if (!e.used) warnings.push(`${e.where}: matches no duplicate; remove it if the source was fixed`);
  }

  // Each item has one item category
  const itemCats = new Map<string, Map<ItemCategory, string>>();
  for (const u of rawUses) {
    if (!itemCats.has(u.item)) itemCats.set(u.item, new Map());
    const m = itemCats.get(u.item)!;
    const c = itemCategory(u.category);
    if (!m.has(c)) m.set(c, u.where);
  }
  for (const [name, m] of itemCats) {
    if (m.size > 1) errors.push(`"${name}" is used as ${[...m].map(([c, w]) => `${c} (${w})`).join(' and ')}`);
  }

  if (errors.length > 0) return { errors, warnings };

  // Builds
  const buildList = [...builds.entries()].sort(([, a], [, b]) => {
    const ka = [a.source, a.rec.class as string, a.rec.build as string, a.rec.url as string] as const;
    const kb = [b.source, b.rec.class as string, b.rec.build as string, b.rec.url as string] as const;
    for (let i = 0; i < ka.length; i++) {
      if (ka[i]! < kb[i]!) return -1;
      if (ka[i]! > kb[i]!) return 1;
    }
    return 0;
  });
  const buildIdx = new Map(buildList.map(([key], i) => [key, i]));
  const outBuilds: Build[] = buildList.map(([, { rec, source }]) => {
    const b: Build = {
      source,
      name: (rec.build as string).trim(),
      class: rec.class as ClassName,
      url: rec.url as string,
      last_updated: rec.last_updated as string,
      variants: rec.variants as string[],
    };
    for (const key of BUILD_OPTIONAL) {
      if (rec[key] !== undefined) Object.assign(b, { [key]: rec[key] });
    }
    return b;
  });

  // Items
  const itemNames = [...itemCats.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const itemIdx = new Map(itemNames.map((n, i) => [n, i]));
  const items: Item[] = itemNames.map((name) => ({ name, category: [...itemCats.get(name)!.keys()][0]! }));

  // Uses, ordered by build, then build variant, then source file order
  const uses = rawUses
    .map(({ buildKey, item, slot, category, rec }) => {
      const build = buildIdx.get(buildKey)!;
      const use: Use = {
        build,
        item: itemIdx.get(item)!,
        variant: rec.variant as string,
        category,
        slot,
      };
      for (const key of USE_OPTIONAL) {
        const v = rec[key];
        if (v === undefined) continue;
        Object.assign(use, { [key]: key === 'stat_priority' ? (v as Rec[]).map(stat) : v });
      }
      const variants = outBuilds[build]!.variants;
      const vi = variants.indexOf(use.variant);
      return { use, order: vi < 0 ? variants.length : vi };
    })
    .sort((a, b) => a.use.build - b.use.build || a.order - b.order)
    .map((u) => u.use);

  const updated = outBuilds.reduce((max, b) => (b.last_updated > max ? b.last_updated : max), '');

  return { db: { season, updated, sources, builds: outBuilds, items, uses }, errors, warnings };
}
