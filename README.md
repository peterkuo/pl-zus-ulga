# PL B2B ZUS Relief Ladder

Forecast monthly Polish JDG (sole proprietorship) social security (*ZUS*) and health (*składka zdrowotna*) costs across the full statutory progression: **Ulga na start** (6 full calendar months, health only) → **Preferencyjny ZUS** (24 full calendar months) → **Mały ZUS Plus** (up to 36 months when prior-year revenue ≤ 120,000 PLN) → **Duży ZUS**.

- **Region scope**: `(A)` Poland-specific statutory tool (`data-region="PL"`), `2025–2026` ZUS rates.
- **Privacy & precision**: 100% local in-browser calculation using integer *grosze* and `Date.UTC()` month arithmetic; zero external requests or uploads.
- **Bilingual UI (Beta)**: Polish (`pl`) and English (`en`) with automatic fallback to `en` (18-language UI scheduled when graduating from Beta).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/pl-zus-ulga/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a standalone single-file copy.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
