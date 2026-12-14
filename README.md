# Iron Codex

<p align="center">
  <img src="docs/branding/banner.svg" alt="Iron Codex: Find every build that uses your item." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/jambolo/iron-codex/actions/workflows/ci.yml"><img src="https://github.com/jambolo/iron-codex/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI" /></a>
  <a href="https://codecov.io/gh/jambolo/iron-codex"><img src="https://codecov.io/gh/jambolo/iron-codex/branch/develop/graph/badge.svg" alt="codecov" /></a>
</p>

Pick a unique, a mythic unique, or a talisman seal and see every build that uses it. The project is a browser app with Node.js CLI tools.

Both read one database per season, built from curated build guides on [d4builds.gg](https://d4builds.gg), [d4guides.gg](https://d4guides.gg), [icy-veins.com](https://www.icy-veins.com), [maxroll.gg](https://maxroll.gg) and [mobalytics.gg](https://mobalytics.gg).

## How to use it

### Browser

In the browser, search for an item and read off the builds that use it, grouped by class, each linked to its guide. The class and source menus narrow the list, and the selected item is kept in the url, so a result can be shared.

### CLI

```sh
pnpm install
pnpm build && pnpm tool:build-db
pnpm tool:query "Harlequin Crest"
```

```
Harlequin Crest (unique)
25 builds, 26 uses in season 16

paladin (7)
  Arbiter of Justice [d4guides.gg]: Helm (mythic) in Endgame
  ...
```

#### Query options

```sh
pnpm tool:query "Harlequin Crest"      # every build that uses it
pnpm tool:query tibault -c necromancer # part of a name, one class
pnpm tool:query --list -s maxroll.gg   # the items one source uses, by build count
pnpm tool:query "the crucible" --json  # machine-readable
```

The name is matched ignoring case, accents and punctuation, and may be a part of the name. When several items match and none exactly, the tool lists them instead of guessing; `--all` reports every match.

| Option                | What it does                                            |
| --------------------- | ------------------------------------------------------- |
| `-c, --class <name>`  | Only this class. Repeatable                             |
| `-s, --source <site>` | Only this source site, such as `maxroll.gg`. Repeatable |
| `--season <id>`       | Season to search. Default: the newest one               |
| `--all`               | Report every item the name matches                      |
| `-l, --list`          | List the matching items and their build counts          |
| `-u, --url`           | Print each build's url                                  |
| `--json`              | Print the result as JSON                                |
| `--data <dir>`        | Database directory. Default: `public/data`              |

Exit code 1 means no item or no build matched, or the database is missing.

See [DEVELOPMENT.md](DEVELOPMENT.md) for build and development instructions.

---

Iron Codex is an unofficial fan-made tool for Diablo® IV. It is not affiliated with or endorsed by Blizzard Entertainment, Inc. Diablo is a trademark of Blizzard Entertainment, Inc.
