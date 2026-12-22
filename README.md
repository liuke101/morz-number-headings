# Number Headings

Automatically number or re-number headings in a Morz document with outline-style numbers (for example `1.1.2`), optionally insert a table of contents, and optionally keep numbering up to date automatically.

A native Morz SDK port by liuke101, rewritten from the Obsidian plugin **Number Headings** by Kevin Albrecht.

Tested on `app.morz.app` 0.3.21 (requires Morz 0.3.21+, for `ctx.vault.process`).

## Installation

The plugin is a folder containing two files:

```text
number-headings/
├── manifest.json
└── main.js
```

Install it on Morz desktop or Morz web (`https://app.morz.app`):

1. Open **Settings → Plugins / Third-party plugins**.
2. Use the install-from-local-folder action and select the `number-headings` folder (or copy the folder into the Morz plugins directory on desktop).
3. Enable **Number Headings**.

No build step, stylesheet, or network access is required.

## Commands

Open the command palette and search for "Number Headings" (or "标题编号" in Chinese):

| Command | Description |
| --- | --- |
| Number all headings in document (and show options) | Number all headings, update the table of contents, then show a result dialog with the resolved settings. |
| Number all headings in document | Number all headings and update the table of contents. No dialog. |
| Remove numbering from all headings in document | Remove generated numbering prefixes from all headings. The table of contents is left as-is. |
| Save settings to front matter | Save the document's resolved settings as a `number headings` front-matter entry. |

The dialog from the first command shows the settings used and offers three actions: don't save, save the settings in the document's front matter, or save them with `auto` enabled so the document is numbered automatically from then on.

If numbering is turned off for a document (`off` in front matter), numbering commands do nothing; the command with options shows a warning. If the document is read-only, an error notice is shown. Saving to front matter requires a saved/named document (an untitled document shows a "Save or name the document first" error).

## Settings

Settings are configured in **Settings → Plugins → Number Headings**. They are used for documents that don't define the `number headings` front-matter key.

| Setting | Default | Description |
| --- | --- | --- |
| Skip top heading level | off | Do not number level-1 headings; numbering starts from level 2. |
| First heading level | 1 | First heading level to number (1–6). |
| Maximum heading level | 6 | Last heading level to number (1–6). Headings above this level are left unchanged. |
| Start numbering at | empty | First number, letter, Roman numeral, or Chinese numeral for the first numbered level (for example `2`, `C`, `IV`, or `三`). |
| Style for level 1 headings | `1` | `1` for numbers, `A` for capital letters, `I` for Roman numerals, `一` for Chinese numerals (`一`, `二`, `三`, ...). |
| Style for lower level headings (below level 1) | `1` | Same styles as above. Lower-level headings render their entire multi-level number in this style, for example `## 1.1`. |
| Separator style for level 1 headings | none | Symbol between a level 1 heading number and its text: none, `:`, ` :`, `.`, ` .`, `-`, ` -`, `—`, ` —`, `、`, `)`, or ` )`. |
| Separator style for lower level headings (below level 1) | none | Same symbols as above, used for lower-level headings. |
| Automatic numbering | off | Automatically number documents when they are opened, switched to, or edited. |
| Table of Contents anchor | empty | Heading suffix that marks where a table of contents is inserted, for example `^toc`. |
| Skip headings anchor | empty | Heading suffix for headings that should not be numbered, for example `^skipped`. |

## Front matter

Document-specific settings live under the `number headings` key in YAML front matter. When this key is present, the global settings above are ignored for that document.

```yaml
---
alias:
- Example Alias
tags:
- example-tag
number headings: first-level 1, start-at 2, max 6, 1.1, auto, contents ^toc, skip ^skipped
---
```

Parts are separated by commas and may appear in any order:

| Part | Meaning |
| --- | --- |
| `off` | Turn off numbering for this document. |
| `auto` | Enable automatic numbering for this document. |
| `first-level N` | Start numbering at heading level `N` (1–6). |
| `max N` | Number only heading levels up to `N` (1–6). |
| `start-at X` | Start the first numbered level at `X` (number, single capital letter, Roman numeral, or Chinese numeral). |
| `contents ^toc` | Insert/update a table of contents below the heading whose raw title ends with `^toc`. |
| `skip ^skipped` | Do not number headings whose raw title ends with `^skipped`. |
| `separator-level-1 S` | Separator for the first numbered level. Used when the two separators differ. |
| `separator-level-other S` | Separator for lower numbered levels. Used when the two separators differ. |
| Format part | Style descriptors joined with `.`, optionally prefixed with `_.`, and optionally followed by a separator. |

### Format part

A format part describes the numbering styles and separator, for example `1.1`, `A.1`, `_.A.1`, `1.1:`, `A.1-`, `I.A —`, `一.1、`, or `_.A.1:`.

- The first style descriptor formats the first numbered level on its own. The second style formats the full multi-level number of lower-level headings, so `一.1` numbers `#` headings with `一` and `##` headings with `1.1`. Valid styles are `1` (numbers), `A` (capital letters), `I` (Roman numerals), and `一` (Chinese numerals).
- A leading `_.` skips the top heading level (`skipTopLevel`), so the first style descriptor applies from level 2 onward. For example `_.A.1` leaves `# Top` untouched, numbers `## Headings` with `A`, and `### Subheadings` with `1.1`.
- An optional trailing separator can be `:`, `.`, `-`, `—`, `)`, `、`, or one of the spaced forms (` :`, ` .`, ` -`, ` —`, ` )`). Leaving it off means no separator. A trailing separator applies to both levels; to use different separators for level 1 and lower levels, set them with `separator-level-1` and `separator-level-other` parts after the format part. For example `number headings: 一.1, separator-level-1 、, separator-level-other :` produces `# 一、 Title` and `## 1.1: Subtitle` (the plugin always places one space after the separator).

When the plugin saves front matter, it writes a canonical comma-separated value and single-quotes it when YAML requires it (for example a value ending in `:`).

### Legacy front-matter keys

When the `number headings` key is absent, these legacy keys are still read. Each legacy key overrides the corresponding global setting; the `header-numbering-*` names are fallbacks for the `number-headings-*` names.

| Key | Type |
| --- | --- |
| `number-headings-skip-top-level` / `header-numbering-skip-top-level` | boolean |
| `number-headings-max-level` / `header-numbering-max-level` | number 1–6 |
| `number-headings-style-level-1` / `header-numbering-style-level-1` | `1`, `A`, `I`, or `一` |
| `number-headings-style-level-other` / `header-numbering-style-level-other` | `1`, `A`, `I`, or `一` |
| `number-headings-separator-level-1` / `header-numbering-separator-level-1` | separator string |
| `number-headings-separator-level-other` / `header-numbering-separator-level-other` | separator string |
| `number-headings-auto` / `header-numbering-auto` | boolean |

## Table of contents behavior

When `contents` is a non-empty block ID (starts with `^` and is longer than two characters), the plugin looks for the last heading whose raw title ends with that anchor and inserts a table of contents directly below it.

- Entries are nested Markdown list items using indentation based on heading levels:

  ```markdown
  - [[#1 Title|1 Title]]
  	- [[#1.1 Section|1.1 Section]]
  		- [[#1.1.1 Subsection|1.1.1 Subsection]]
  ```

- Link targets and display text use the post-numbering heading text (without the trailing block-ID anchor). Skipped headings and headings above `maxLevel` appear with their unchanged heading text.
- An existing list block directly after the TOC heading is replaced; scanning stops at the first non-list line or the next heading. If there is no existing list, the table is inserted at the start of the line after the TOC heading.
- Numbering and TOC edits are applied together in one transaction (one undo step). Running the command again on an already-numbered document produces no changes.

## Automatic numbering

Automatic numbering runs in the background when the resolved settings for the active document have `auto` enabled (global setting or `auto` in the `number headings` front matter) and `off` is not set.

- Checks run shortly after activation (~300 ms), after switching documents (~200 ms), after editing (~900 ms debounce), and after plugin settings change (~900 ms debounce). Edits marked `api` or `remote` are ignored to avoid feedback loops.
- Only missing/different numbering and TOC edits are applied; read-only documents and background failures are skipped silently (errors are logged to the console, not shown as notices).
- Use `off` in front matter to disable automatic numbering for a specific document.

## Migration notes

This plugin is rewritten as a **native Morz SDK plugin**, not an Obsidian compatibility-layer plugin:

- `main.js` is a single CommonJS file exporting `activate(ctx)` and `deactivate()`; it uses only `ctx.*` APIs and has no imports/requires.
- Commands use `ctx.ui.command`; settings use `ctx.settings.defineSchema` with bilingual labels/help/options and `ctx.settings.onChange`; the result dialog uses `ctx.ui.floating` with a small card built from theme CSS variables (`.button` / `.button-primary`).
- Editor changes use a pure planning layer over `ctx.active.text()` / `headings()` and a single `ctx.active.applyChanges(...)` transaction; timers use `ctx.timers`; front matter is written through `ctx.vault.process` with a pure byte-preserving YAML editor (so the active editor buffer and disk stay in sync).
- All user-visible text is bilingual (English/Chinese) via `ctx.i18n.t`.
- Obsidian-only pieces (Modal, SettingTab, `processFrontMatter`, editor transactions, interval polling) were replaced with Morz-native equivalents; there is no dependency on the Obsidian compatibility layer.

## Credits and license

Morz native port: **liuke101**.

Original Obsidian plugin: **Number Headings** by **Kevin Albrecht** (<https://github.com/onlyafly/number-headings-obsidian>), inspired by <https://github.com/hipstersmoothie/obsidian-plugin-toc>.

License: MIT (Copyright (c) 2021 Kevin Albrecht). This native Morz port keeps the same license and preserves the original copyright notice.