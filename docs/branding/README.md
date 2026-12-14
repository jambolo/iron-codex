# Iron Codex Brand Guide

Live preview: run `pnpm dev`, then open `/docs/branding/`.

The visual style draws on the dark-fantasy look of the official Diablo IV website: warm leather grounds, blood-to-ember buttons, a serif display face over a humanist sans, and tarnished frames. Every asset here is original. No Blizzard fonts, images, logos, or textures are used.

## Name and voice

- **Name:** Iron Codex. Write it as two words in title case. Use uppercase only in the wordmark and headings.
- **Tagline:** _Find every build that uses your item._
- **Descriptor:** Pick a unique, a mythic unique, or a talisman seal and see every build that uses it.
- **Voice:** terse, grim, and precise, like a ledger kept in a crypt. No jokes in UI copy.

## Logo

| Asset    | Path                                                   |
| -------- | ------------------------------------------------------ |
| Mark     | [mark.svg](mark.svg)         |
| Wordmark | [wordmark.svg](wordmark.svg) |
| Favicon  | [public/favicon.svg](../../public/favicon.svg)               |
| Banner   | [banner.svg](banner.svg)     |

- The mark is an iron codex with a blood gem, set in a pointed-arch plate with a bronze rim.
- In HTML, set the wordmark as live text with `.ic-wordmark`: Cinzel Decorative 700 with an ember-gold gradient.
- The SVG wordmark uses `<text>`. Convert it to outlines before using it outside the web.
- The README banner (1280×320) has its text already converted to outlines, so it renders without the fonts installed. If the mark or fonts change, regenerate it with the text converted to outlines.
- Minimum size is 16 px for the mark and 160 px wide for the wordmark. Clear space is one quarter of the mark's height.
- Don't recolor or stretch the logo, add horns, flames, or dripping metal to it, or pair it with Blizzard logos or the "IV" numeral.

## Color

Tokens are defined in [src/styles/theme.css](../../src/styles/theme.css) as `--ic-*`.

| Group           | Tokens (dark → light)                                                                     |
| --------------- | ----------------------------------------------------------------------------------------- |
| Soot & stone    | abyss `#0d0a09`, soot-900 `#120e0c`, 800 `#1a1613`, 700 `#231e1a`, 600 `#2d2722`          |
| Aged leather    | leather-900 `#2f201d`, 700 `#45352e`, 500 `#5e5043`, 300 `#8a8068`, 100 `#a39d82`         |
| Tarnished frame | frame-dark `#1c2827`, frame `#33424a`, frame-light `#56636e`                              |
| Blood & ember   | blood-900 `#3b0510`, blood-700 `#5c0a06`, blood `#9c0f0b`, rust `#742009`, ember-gold `#b07a28`, ember `#e3a878` |
| Text            | bone `#f4f1e6`, ivory `#d6cbb0`, tallow `#b9aa92`, ash `#8a8682`                          |
| Item categories | unique `#d4a865`, mythic `#c07cff`, seal `#5fb3a8`                                        |

- **Page ground:** leather-900 with procedural grain (`--ic-grain`), black side vignettes, and a faint center glow.
- **Text:** headings use bone, body text ivory, secondary text tallow, and fine print ash.
- **Links:** ember, turning ivory on hover. Blood is for fills only, never text.
- **Frames and dividers:** tarnished slate, not gold.
- The item-category colors were chosen for this app and aren't sampled from the game.

## Typography

| Role     | Font                                                                       | Use                                            |
| -------- | -------------------------------------------------------------------------- | ---------------------------------------------- |
| Wordmark | [Cinzel Decorative](https://fonts.google.com/specimen/Cinzel+Decorative)   | 700, gradient fill                             |
| Headings | [Cinzel](https://fonts.google.com/specimen/Cinzel)                         | 400, uppercase, 0.04em tracking; buttons at 600 |
| Body     | [Alegreya Sans](https://fonts.google.com/specimen/Alegreya+Sans)           | 500; italic for taglines; 700 for emphasis     |

All three fonts use the SIL Open Font License and are self-hosted with `@fontsource/*`. Don't use Exocet or Old Fenris, the commercial or proprietary faces the game uses.

## Components

| Class                    | Description                                                              |
| ------------------------ | ------------------------------------------------------------------------ |
| `.ic-panel`              | Soot plate with a double slate frame and diamond studs on the top corners |
| `.ic-divider`            | Fading slate rules around a blood lozenge (`<div class="ic-divider"><span></span></div>`) |
| `.ic-button`             | Primary button: blood → rust → ember-gold gradient over grain; gold wash on hover |
| `.ic-button--secondary`  | Secondary button: aged-leather gradient; flat pale leather on hover       |
| `.ic-input`              | Translucent black field with a white hairline border                     |
| `.ic-unique`, `.ic-mythic`, `.ic-seal` | Item-category text colors                                  |
| `.ic-header`, `.ic-hero`, `.ic-main`, `.ic-footer` | Site chrome                                    |

## Legal

Put this disclaimer in the footer of every page:

> Iron Codex is an unofficial fan-made tool for Diablo® IV. It is not affiliated with or endorsed by Blizzard Entertainment, Inc. Diablo is a trademark of Blizzard Entertainment, Inc.

- Mention the game by name only in plain text, to say what the tool is for (nominative use).
- Don't use Blizzard logos, the Diablo or Diablo IV wordmarks, game fonts, button or leather texture images, screenshots, item icons, or character art.
- Item, aspect, and seal names count as factual references. Game art does not.
