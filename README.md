# TextFitLab

**Catch translation mistakes while the copy is still easy to change.** Open two JSON catalogs side by side, set the available width of a button or label, and see which translations need attention. Switch direction to review right-to-left text. No build, server or account required.

## Try it

1. Download this repository from GitHub using **Code → Download ZIP**. Extract the folder and open `index.html` in a current desktop browser. Keep the adjacent JavaScript and CSS files together.
2. The built-in checkout example has one missing key, a swapped placeholder and a long German label. Move the width slider and filter by **Too wide**.
3. Paste or load your own source and target JSON. Choose a font size and set the available **text width**, excluding padding. Overflowing previews can be scrolled. The full string also appears below the preview.
4. Export a JSON report with all keys, issues, measured widths and review settings. Search and filters affect only the displayed results.

The page works locally and uses no remote scripts, fonts, analytics or storage. The export includes both catalogs' strings. Review them before sharing.

## Example review

| Source | Translation | Finding |
| --- | --- | --- |
| `Hi, {name}` | `Hallo, {user}` | Restore `{name}` and check `{user}` |
| `Pay now` | `Zahlung jetzt abschließen` | Check against the current pixel budget |
| `{{count}} items` | `{{count}} Artikel` | Same placeholders |

## Automate content checks

Node.js 20+ runs the same key and placeholder checks without a browser or dependencies.

```sh
node check.cjs source.json target.json
node check.cjs source.json target.json --json
node --test test.cjs
```

The supplied catalogs match. Delete `{name}` from a **copy** of target.json to reproduce a failure. The command returns 0 for a match, 1 for review findings and 2 for input errors. JSON output has one row per key. The CLI leaves pixels null because system font metrics require a browser.

## Boundaries

- Supply UTF-8 JSON objects with string leaves, nested up to 64 levels. File picker limit is 2 MiB per file. The browser renders up to 200 matching rows and exports every row. JSON parsing keeps the last occurrence of duplicate keys.
- Keys are [JSON Pointers](https://www.rfc-editor.org/rfc/rfc6901), so literal slashes and nested keys stay distinct. A blank translation is flagged when the original contains non-whitespace text.
- The token check compares counts and spellings for simple `{name}`, `{{name}}`, `${name}`, `%s`, `%d`, `%1$s` and `%(name)d` forms. Ordering is ignored. Escapes, ICU plural syntax, markup and printf formatting rules need separate review.
- Width is an estimate for a single line of literal text in the local system font. Actual fonts, substitutions, whitespace, multiline content and shaping can change the result. Confirm important screens inside the product.

## Contributing

Use synthetic catalogs when reporting a mismatch. Include the browser, font size and text width for rendering issues. Add a small case to `test.cjs` for logic changes. The browser smoke test in this repository also exercises search, filtering, error recovery and layout.

[MIT license](LICENSE) · Built with AI assistance.
