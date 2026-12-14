import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import type { SeasonEntry, SeasonIndex } from '../db.js';
import { buildSeason, type SourceInput } from './season-db.js';

// CLI tool: node dist/tools/build-db.js [season ...] [--sources <dir>] [--out <dir>]
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    sources: { type: 'string', default: 'sources' },
    out: { type: 'string', default: 'public/data' },
  },
});

const fail = (msg: string): never => {
  console.error(msg);
  process.exit(1);
};

const SEASON_DIR = /^s(\d+)$/;
const seasonFile = (id: number) => new RegExp(`^s${id}\\.[0-9a-f]+\\.json$`);
const ANY_SEASON_FILE = /^s\d+\.[0-9a-f]+\.json$/;

const sourcesDir = values.sources;
const outDir = values.out;

const sourceDirs = readdirSync(sourcesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const available = new Set<number>();
for (const s of sourceDirs) {
  for (const d of readdirSync(join(sourcesDir, s), { withFileTypes: true })) {
    const m = d.isDirectory() ? SEASON_DIR.exec(d.name) : null;
    if (m) available.add(Number(m[1]));
  }
}

const seasons = positionals.length
  ? positionals.map((p) => {
      const m = /^s?(\d+)$/i.exec(p);
      if (!m) return fail(`invalid season "${p}"`);
      const id = Number(m[1]);
      if (!available.has(id)) fail(`no source has data for season ${id}`);
      return id;
    })
  : [...available].sort((a, b) => a - b);
if (seasons.length === 0) fail(`no season folders found under ${sourcesDir}`);

const aliasPath = join(sourcesDir, 'aliases.json');
let aliases: Record<string, string> = {};
if (existsSync(aliasPath)) {
  const parsed: unknown = JSON.parse(readFileSync(aliasPath, 'utf8'));
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    Array.isArray(parsed) ||
    !Object.values(parsed).every((v) => typeof v === 'string')
  ) {
    fail(`${aliasPath}: must be an object of "name": "canonical name" strings`);
  }
  aliases = parsed as Record<string, string>;
}

mkdirSync(outDir, { recursive: true });
const indexPath = join(outDir, 'seasons.json');
const entries = new Map<number, SeasonEntry>();
if (positionals.length && existsSync(indexPath)) {
  for (const e of (JSON.parse(readFileSync(indexPath, 'utf8')) as SeasonIndex).seasons) entries.set(e.id, e);
}

let failed = false;
for (const id of seasons) {
  const tag = `s${id}`;
  const inputs: SourceInput[] = [];
  for (const source of sourceDirs) {
    const dir = join(sourcesDir, source, tag);
    if (!existsSync(dir)) continue;
    const buildsFile = join(dir, 'builds.jsonl');
    const itemsFile = join(dir, 'items.jsonl');
    if (!existsSync(buildsFile) || !existsSync(itemsFile)) {
      console.error(`${tag}: error: ${dir} needs builds.jsonl and items.jsonl`);
      failed = true;
      continue;
    }
    const sourceErrorsFile = join(dir, 'source-errors.json');
    inputs.push({
      source,
      buildsFile,
      buildsText: readFileSync(buildsFile, 'utf8'),
      itemsFile,
      itemsText: readFileSync(itemsFile, 'utf8'),
      ...(existsSync(sourceErrorsFile) && { sourceErrorsFile, sourceErrorsText: readFileSync(sourceErrorsFile, 'utf8') }),
    });
  }

  const { db, errors, warnings } = buildSeason(id, inputs, aliases);
  for (const w of warnings) console.warn(`${tag}: warning: ${w}`);
  if (!db || errors.length) {
    for (const e of errors) console.error(`${tag}: error: ${e}`);
    console.error(`${tag}: ${errors.length} errors, nothing written`);
    failed = true;
    continue;
  }

  const json = JSON.stringify(db);
  const file = `${tag}.${createHash('sha256').update(json).digest('hex').slice(0, 8)}.json`;
  for (const f of readdirSync(outDir)) {
    if (seasonFile(id).test(f) && f !== file) rmSync(join(outDir, f));
  }
  writeFileSync(join(outDir, file), json);
  entries.set(id, { id, file, updated: db.updated });
  console.log(
    `${tag}: ${file}: ${db.sources.length} sources, ${db.builds.length} builds, ${db.items.length} items, ${db.uses.length} uses`,
  );
}

if (!positionals.length && !failed) {
  for (const f of readdirSync(outDir)) {
    if (ANY_SEASON_FILE.test(f) && ![...entries.values()].some((e) => e.file === f)) rmSync(join(outDir, f));
  }
}

if (entries.size) {
  const list = [...entries.values()].sort((a, b) => b.id - a.id);
  const index: SeasonIndex = { current: list[0]!.id, seasons: list };
  writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
}

if (failed) process.exitCode = 1;
