# CLAUDE.md

`@mashlom.me/a11y`: an accessibility widget for Israeli sites (Regulation 35 / SI 5568). The whole library is one UMD file, [src/mashlom-a11y.js](src/mashlom-a11y.js). It is published on npm and loaded on live sites, so every change ships to other people's pages.

**Read [README.md](README.md) Part 2 before changing code.** It holds the setup, the invariants table, the pitfalls already hit, the new-feature checklist and the release steps. This file adds only what an agent tends to miss.

## The contract: zero footprint

Until a visitor turns something on, a page with the widget must be identical to the page without it: DOM, every computed style, listeners, globals. Reset and `destroy()` must restore it exactly. The tests `idle: loading the library changes nothing`, `all features on, then reset` and `destroy() removes the widget` prove this by diffing full computed-style snapshots. A change that makes them fail is a bug in the change, never a reason to loosen the snapshot.

## Code in `src/`

- Runs in the browser as is: ES2018, `var`/`function`/prototypes, no `?.`/`??`, no runtime dependencies.
- The UI lives in an open shadow root mounted on `<html>`, outside `<body>`. `build()` writes its markup and runs again on `setLang()`. Listeners sit on the shadow root (`mount()`), and elements are reached through `this.els`.
- Page CSS selectors start with `body` (the one exception is the `filter` on `html`).
- An option or API change touches four places together: `DEFAULT_OPTIONS` / `api` in the source, [src/mashlom-a11y.d.ts](src/mashlom-a11y.d.ts), and the options/API sections of **both** [README.md](README.md) (English, shown on npm) and [README.he.md](README.he.md).
- New UI text goes in `I18N.he` and `I18N.en`. Other languages fall back to English (`resolveLang`).

## Done means

1. `npm test` is green: 3 browsers (Chromium, Firefox, WebKit), all specs. Add a spec in [test/a11y.spec.js](test/a11y.spec.js) for every behaviour you add or fix.
2. `npm run test:dist` is green when the change could behave differently minified.
3. You checked the demo by keyboard (Tab, Shift+Tab, Enter, Escape) in RTL and LTR.

Work on a branch and open a PR to `main`.

## Releasing

Releases need the maintainer's npm 2FA code, so the maintainer runs the publish step. Prepare everything up to it. The OTP expires during the minute of tests that `npm publish` runs first, so the release is: `npm version <patch|minor|major>`, then `npm run build && npm test`, then `npm publish --ignore-scripts --otp=<code>`, then `git push --follow-tags`. Choose the semver bump by README Part 2 §7. Changing a default behaviour counts as breaking.

## Who uses it

The sibling repo [accessible-er](https://github.com/mashlom/accessible-er) imports it from npm (`MashlomA11y.init` in `src/main.tsx`, `setLang` following the site's language). A new version reaches that site only after it is published **and** the site's dependency and lockfile are bumped.
