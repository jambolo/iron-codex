import './styles/theme.css';
import { CLASSES, type ClassName, type SeasonDb, type SeasonIndex } from './db.js';
import {
  categoryClass,
  categoryLabel,
  groupByClass,
  itemCounts,
  itemUses,
  searchItems,
  slotSummary,
  variantSummary,
  type BuildUses,
  type Filter,
} from './query.js';

// Browser entry point: pick an item, see every build that uses it.

const MAX_ITEMS = 300;

const need = <T extends Element>(id: string): T => {
  const el = document.querySelector<T>(`#${id}`);
  if (!el) throw new Error(`#${id} is missing from the page`);
  return el;
};

const ui = {
  search: need<HTMLFormElement>('search'),
  query: need<HTMLInputElement>('item-query'),
  classFilter: need<HTMLSelectElement>('class-filter'),
  sourceFilter: need<HTMLSelectElement>('source-filter'),
  status: need<HTMLParagraphElement>('status'),
  columns: need<HTMLDivElement>('columns'),
  itemsHeading: need<HTMLHeadingElement>('items-heading'),
  items: need<HTMLUListElement>('items'),
  results: need<HTMLElement>('results'),
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const option = (value: string, label: string): HTMLOptionElement => {
  const o = el('option', undefined, label);
  o.value = value;
  return o;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Shown with a date-only source's midnight timestamp as well, so the date alone is what is displayed.
const asDate = (iso: string) => iso.slice(0, 10);

let db: SeasonDb | undefined;
let selected: number | undefined;

const filter = (): Filter => ({
  classes: ui.classFilter.value === '' ? [] : [ui.classFilter.value as ClassName],
  sources: ui.sourceFilter.value === '' ? [] : [ui.sourceFilter.value],
});

/**
 * The items matching the search box, narrowed by the filters, with how many builds use each. With an
 * empty box they come most used first; with a query, closest name first.
 */
function matchingItems(): { index: number; name: string; builds: number }[] {
  if (!db) return [];
  const counts = itemCounts(db, filter());
  const rows = counts.map((c) => ({ index: c.index, name: c.item.name, builds: c.builds }));
  if (ui.query.value.trim() === '') return rows;
  const byIndex = new Map(rows.map((r) => [r.index, r]));
  return searchItems(db, ui.query.value)
    .map((i) => byIndex.get(i))
    .filter((r) => r !== undefined);
}

function renderItems(matches: ReturnType<typeof matchingItems>): void {
  ui.itemsHeading.textContent = `${plural(matches.length, 'item')}`;
  ui.items.replaceChildren();
  let current: HTMLButtonElement | undefined;
  for (const match of matches.slice(0, MAX_ITEMS)) {
    const button = el('button', 'ic-items__item');
    button.type = 'button';
    button.append(el('span', 'ic-items__name', match.name), el('span', 'ic-items__count', String(match.builds)));
    if (match.index === selected) {
      button.classList.add('is-selected');
      button.setAttribute('aria-current', 'true');
      current = button;
    }
    button.addEventListener('click', () => select(match.index));
    const li = el('li');
    li.append(button);
    ui.items.append(li);
  }
  if (matches.length > MAX_ITEMS) {
    const li = el('li', 'ic-items__more', `${matches.length - MAX_ITEMS} more. Type to narrow the list.`);
    ui.items.append(li);
  }
  // Keeps the selected item in view, including when a link selected an item far down the list.
  current?.scrollIntoView({ block: 'nearest' });
}

function buildRow(entry: BuildUses): HTMLLIElement {
  const li = el('li', 'ic-build');
  const link = el('a', 'ic-build__name', entry.build.name);
  link.href = entry.build.url;
  link.rel = 'noopener noreferrer';
  link.target = '_blank';
  const meta = el('span', 'ic-build__meta');
  meta.append(el('span', 'ic-build__source', entry.source), el('span', 'ic-build__date', asDate(entry.build.last_updated)));
  if (entry.build.tier) meta.append(el('span', 'ic-build__tier', `tier ${entry.build.tier}`));
  li.append(link, meta, el('span', 'ic-build__slots', slotSummary(entry)), el('span', 'ic-build__variants', variantSummary(entry)));
  return li;
}

function renderResults(): void {
  ui.results.replaceChildren();
  if (!db) return;
  if (selected === undefined) {
    ui.results.append(
      el('h2', undefined, 'Pick an item'),
      el(
        'p',
        'ic-results__hint',
        'Choose a unique, mythic unique, set charm or mythic seal to see every build that uses it. The list is ordered by how many builds use the item.',
      ),
    );
    return;
  }

  const result = itemUses(db, selected, filter());
  const heading = el('h2', categoryClass(result.item.category), result.item.name);
  const summary = el(
    'p',
    'ic-results__summary',
    `${categoryLabel(result.item.category)} — ${plural(result.builds.length, 'build')}, ${plural(result.useCount, 'use')}`,
  );
  ui.results.append(heading, summary);

  if (result.builds.length === 0) {
    ui.results.append(el('p', 'ic-results__hint', 'No build matches the current filters.'));
    return;
  }

  for (const group of groupByClass(result.builds)) {
    ui.results.append(el('h3', 'ic-results__class', `${group.class} (${group.builds.length})`));
    const list = el('ul', 'ic-build-list');
    for (const entry of group.builds) list.append(buildRow(entry));
    ui.results.append(list);
  }
}

/** Puts the selected item in the url, so the page can be linked to and reloaded. */
function syncHash(): void {
  const name = selected === undefined ? '' : (db?.items[selected]?.name ?? '');
  const hash = name === '' ? '' : `#item=${encodeURIComponent(name)}`;
  if (hash !== location.hash) history.replaceState(null, '', hash === '' ? location.pathname + location.search : hash);
}

function render(): void {
  const matches = matchingItems();
  // Keep a selection only while it is still in the list, so a filter cannot strand a hidden item.
  if (selected !== undefined && !matches.some((m) => m.index === selected)) {
    selected = undefined;
    syncHash();
  }
  renderItems(matches);
  renderResults();
}

function select(index: number | undefined): void {
  selected = index;
  syncHash();
  render();
}

/** Selects the item named in the url hash, e.g. #item=Harlequin%20Crest. */
function selectFromHash(): void {
  if (!db) return;
  const name = /^#item=(.*)$/.exec(location.hash)?.[1];
  if (name === undefined) return;
  const wanted = decodeURIComponent(name);
  const index = searchItems(db, wanted).find((i) => db!.items[i]!.name === wanted);
  if (index === undefined) return;
  ui.query.value = '';
  selected = index;
}

async function load(): Promise<void> {
  const base = import.meta.env.BASE_URL;
  // The index is small and changes with the data, so it is never cached; the season files are content-addressed.
  const index = (await (await fetch(`${base}data/seasons.json`, { cache: 'no-store' })).json()) as SeasonIndex;
  const entry = index.seasons.find((s) => s.id === index.current) ?? index.seasons[0];
  if (!entry) throw new Error('seasons.json lists no season');
  db = (await (await fetch(`${base}data/${entry.file}`)).json()) as SeasonDb;

  ui.classFilter.append(option('', 'Any class'), ...CLASSES.map((c) => option(c, c)));
  ui.sourceFilter.append(option('', 'Any source'), ...db.sources.map((s) => option(s, s)));
  ui.status.textContent = `Season ${db.season}: ${plural(db.builds.length, 'build')} from ${plural(
    db.sources.length,
    'source',
  )}, updated ${asDate(db.updated)}.`;
  ui.columns.hidden = false;

  selectFromHash();
  render();
}

ui.search.addEventListener('submit', (e) => {
  e.preventDefault();
  const first = matchingItems()[0];
  if (first) select(first.index);
});
ui.query.addEventListener('input', render);
ui.classFilter.addEventListener('change', render);
ui.sourceFilter.addEventListener('change', render);
window.addEventListener('hashchange', () => {
  selectFromHash();
  render();
});

void load().catch((e: unknown) => {
  ui.status.textContent = `Could not load the build database: ${e instanceof Error ? e.message : String(e)}`;
  ui.status.classList.add('ic-status--error');
});
