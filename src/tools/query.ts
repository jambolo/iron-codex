import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { CLASSES, type ClassName, type SeasonDb, type SeasonIndex, type Use } from '../db.js';
import {
  categoryLabel,
  groupByClass,
  isExactMatch,
  itemCounts,
  itemUses,
  searchItems,
  slotSummary,
  useLabel,
  variantSummary,
  type Filter,
  type ItemUses,
} from '../query.js';

// CLI tool: node dist/tools/query.js <item name> [options]
const USAGE = `usage: query <item name> [options]

Lists every build that uses a unique, mythic unique, set charm or mythic seal.
The name is matched ignoring case, accents and punctuation, and may be a part of
the name, such as "tibault".

Options:
  -c, --class <name>   only this class; repeatable
  -s, --source <site>  only this source site, such as maxroll.gg; repeatable
      --season <id>    season to search (default: the newest one)
      --all            report every item the name matches, not just an exact match
  -l, --list           list the matching items and their build counts, no builds
  -u, --url            print each build's url
      --json           print the result as JSON
      --data <dir>     database directory (default: public/data)
  -h, --help           show this help
  -v, --version        show the version`;

// Annotated as a never-returning type, so a bare `if (bad) fail(...)` narrows what follows.
const fail: (msg: string) => never = (msg) => {
  console.error(msg);
  process.exit(1);
};

function parse() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        class: { type: 'string', short: 'c', multiple: true, default: [] },
        source: { type: 'string', short: 's', multiple: true, default: [] },
        season: { type: 'string' },
        all: { type: 'boolean', default: false },
        list: { type: 'boolean', short: 'l', default: false },
        url: { type: 'boolean', short: 'u', default: false },
        json: { type: 'boolean', default: false },
        data: { type: 'string', default: 'public/data' },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
      },
    });
  } catch (e) {
    return fail(`${e instanceof Error ? e.message : String(e)}\n\n${USAGE}`);
  }
}

const { values, positionals } = parse();

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

if (values.version) {
  // package.json is two levels up from both src/tools and dist/tools
  const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string };
  console.log(pkg.version);
  process.exit(0);
}

const text = positionals.join(' ').trim();
if (text === '' && !values.list) fail(USAGE);

// The database directory holds seasons.json and one s<id>.<hash>.json per season.
const dataDir = values.data;
const indexPath = join(dataDir, 'seasons.json');
if (!existsSync(indexPath)) {
  fail(`${indexPath} not found. Run "pnpm build && pnpm tool:build-db" first, or pass --data <dir>.`);
}
const index = JSON.parse(readFileSync(indexPath, 'utf8')) as SeasonIndex;

const wanted = values.season === undefined ? index.current : Number(/^s?(\d+)$/i.exec(values.season)?.[1] ?? NaN);
if (!Number.isInteger(wanted)) fail(`invalid season "${values.season}"`);
const entry = index.seasons.find((s) => s.id === wanted);
if (!entry) fail(`no database for season ${wanted}; it has ${index.seasons.map((s) => s.id).join(', ')}`);

const dbPath = join(dataDir, entry.file);
if (!existsSync(dbPath)) {
  fail(`${dbPath} not found, though ${indexPath} lists it. Run "pnpm tool:build-db ${entry.id}" to rebuild it.`);
}
const db = JSON.parse(readFileSync(dbPath, 'utf8')) as SeasonDb;

for (const cls of values.class) {
  if (!(CLASSES as readonly string[]).includes(cls)) fail(`unknown class "${cls}"; it is one of ${CLASSES.join(', ')}`);
}
for (const source of values.source) {
  if (!db.sources.includes(source)) fail(`unknown source "${source}"; season ${db.season} has ${db.sources.join(', ')}`);
}
const filter: Filter = { classes: values.class as ClassName[], sources: values.source };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// A use without the build and item indexes, which refer to arrays the JSON output does not carry.
const bare = (use: Use) => Object.fromEntries(Object.entries(use).filter(([key]) => key !== 'build' && key !== 'item'));

function report(result: ItemUses): string {
  const lines = [
    `${result.item.name} (${categoryLabel(result.item.category)})`,
    `${plural(result.builds.length, 'build')}, ${plural(result.useCount, 'use')} in season ${db.season}`,
  ];
  for (const group of groupByClass(result.builds)) {
    lines.push('', `${group.class} (${group.builds.length})`);
    for (const entry of group.builds) {
      lines.push(`  ${entry.build.name} [${entry.source}]: ${slotSummary(entry)} in ${variantSummary(entry)}`);
      if (values.url) lines.push(`    ${entry.build.url}`);
    }
  }
  if (result.builds.length === 0) lines.push('', 'No build matches.');
  return lines.join('\n');
}

const matches = searchItems(db, text);
const exact = matches.filter((i) => isExactMatch(db.items[i]!, text));
const chosen = values.all || matches.length <= 1 ? matches : exact.length > 0 ? exact : [];

if (matches.length === 0) {
  fail(`No item matches "${text}" in season ${db.season}. Try "query --list" to see them all.`);
}

if (values.list || chosen.length === 0) {
  // Several items match and none of them exactly: list them instead of guessing.
  // itemCounts leaves out items no matching build uses, so a class or source filter drops them here too.
  const counts = new Map(itemCounts(db, filter).map((c) => [c.index, c.builds]));
  const rows = matches.filter((i) => counts.has(i)).map((i) => ({ name: db.items[i]!.name, builds: counts.get(i)! }));
  if (rows.length === 0) fail(`No build matches${text === '' ? '' : ` "${text}"`} in season ${db.season}.`);
  if (values.json) {
    console.log(JSON.stringify({ season: db.season, query: text, items: rows }, null, 2));
  } else {
    if (!values.list) console.log(`"${text}" matches ${plural(matches.length, 'item')}. Name one, or pass --all.\n`);
    const width = rows.reduce((w, r) => Math.max(w, r.name.length), 0);
    for (const row of rows)
      console.log(`${row.name.padEnd(width)}  ${String(row.builds).padStart(4)} ${row.builds === 1 ? 'build' : 'builds'}`);
  }
  process.exit(0);
}

const results = chosen.map((i) => itemUses(db, i, filter));
if (values.json) {
  console.log(
    JSON.stringify(
      {
        season: db.season,
        updated: db.updated,
        query: text,
        items: results.map((r) => ({
          name: r.item.name,
          category: r.item.category,
          builds: r.builds.map((e) => ({
            name: e.build.name,
            class: e.build.class,
            source: e.source,
            url: e.build.url,
            last_updated: e.build.last_updated,
            uses: e.uses.map((u) => ({ label: useLabel(u), ...bare(u) })),
          })),
        })),
      },
      null,
      2,
    ),
  );
} else {
  console.log(results.map(report).join('\n\n'));
}
