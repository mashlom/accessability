# @mashlom.me/a11y – Accessibility widget for websites

[עברית](https://github.com/mashlom/accessability/blob/main/README.he.md)

A dependency-free JavaScript library that adds a small accessibility button to any website. Clicking it opens a menu where visitors can enlarge text, switch contrast modes, highlight links and more. Every change is reversible with one click on "Reset settings". The UI is Hebrew/RTL first, with English built in.

Until a visitor turns a feature on, the site behaves **exactly** as it does without the library. The library does not touch the site's DOM, adds no CSS to the page, and leaves no event listeners on it.

> **⚠️ Disclaimer: This library is provided "as is", without warranty of any kind. The authors and maintainers take no responsibility for any of its content, including the texts, the generated accessibility statement and the guidance in this document, or for any result of using it, including legal or regulatory compliance. Use of this library is at the user's sole responsibility.**
>
> **השימוש בספרייה הוא באחריות המשתמש בלבד.**

- [Part 1 – Getting Started: using the library](#part-1--getting-started-using-the-library)
- [Part 2 – Development and contributing](#part-2--development-and-contributing)

---

# Part 1 – Getting Started: using the library

## 1. Quick start: one script tag

Add this line to every page of your site, preferably inside `<head>`:

```html
<script src="https://cdn.jsdelivr.net/npm/@mashlom.me/a11y@1/dist/mashlom-a11y.min.js"
        data-statement-url="/accessibility-statement"></script>
```

That's it. The accessibility button appears automatically in the bottom-left corner.

- `@1` in the URL loads the latest 1.x release, so bug fixes arrive automatically. To pin an exact version, use e.g. `@1.0.1`.
- You can also download `dist/mashlom-a11y.min.js` and host it yourself.
- Load it in `<head>` without `defer`. That way the visitor's saved settings (e.g. dark contrast) are applied before the page is shown, with no flash.

## 2. Install with npm (React, Vue, Next.js, bundlers)

```bash
npm install @mashlom.me/a11y
```

```js
import MashlomA11y from '@mashlom.me/a11y';      // or: const MashlomA11y = require('@mashlom.me/a11y');

MashlomA11y.init({
  statementUrl: '/accessibility-statement',
  position: 'bottom-left',
});
```

When imported through npm there is no auto-init, so you need to call `init()`. Call it once, on the client, for example in a `useEffect` of your root component. The library is SSR-safe: in an environment without `document` it does nothing.

TypeScript types ship with the package (`src/mashlom-a11y.d.ts`): `MashlomA11yOptions`, `MashlomA11yState`, `MashlomA11yApi`.

If your site switches languages, keep the menu in the same language with `setLang` (the visitor's settings stay as they are):

```js
MashlomA11y.init({ lang: currentLang });
// ...whenever the site's language changes:
MashlomA11y.setLang(newLang);   // 'he' and 'en' are built in; other languages fall back to English
```

Next.js (App Router) example:

```jsx
'use client';
import { useEffect } from 'react';
import MashlomA11y from '@mashlom.me/a11y';

export default function A11yWidget() {
  useEffect(() => {
    MashlomA11y.init({ statementUrl: '/accessibility' });
    return () => MashlomA11y.destroy();
  }, []);
  return null;
}
```

## 3. Configuration

There are three ways to pass options. All three accept the same options.

**A. Data attributes on the script tag**, for simple settings:

```html
<script src=".../mashlom-a11y.min.js"
        data-position="bottom-right"
        data-primary-color="#7b1fa2"
        data-statement-url="/accessibility"></script>
```

**B. A global object** defined **before** the script, for complex settings:

```html
<script>
  window.MashlomA11yConfig = {
    position: 'bottom-right',
    statement: {
      organization: 'Your business name',
      coordinator: { name: 'Israel Israeli', phone: '03-1234567', email: 'access@example.co.il' },
      updated: '30.11.2026',
      extraHtml: '<p>The following adjustments were made on this site: ...</p>'
    }
  };
</script>
<script src=".../mashlom-a11y.min.js"></script>
```

**C. Manual init** with `data-auto-init="false"`:

```html
<script src=".../mashlom-a11y.min.js" data-auto-init="false"></script>
<script>
  MashlomA11y.init({ lang: 'en', position: 'top-left' });
</script>
```

### Options

| Option | Data attribute | Default | Description |
|---|---|---|---|
| `lang` | `data-lang` | `'he'` | `'he'` or `'en'`. Any other language (e.g. `'ru'`) shows the English texts, unless `texts` gives that language's texts. Change it later with `setLang()` |
| `texts` | – | – | Override UI texts, e.g. `{ title: 'Accessibility' }`. The keys are in `I18N` in the source |
| `position` | `data-position` | `'bottom-left'` | `bottom-left`, `bottom-right`, `top-left`, `top-right`, `middle-left`, `middle-right` |
| `offsetX` / `offsetY` | `data-offset-x` / `data-offset-y` | `16` | Distance from the screen edge (number in px, or a CSS value) |
| `buttonSize` | `data-button-size` | `44` | Button size |
| `primaryColor` | `data-primary-color` | `#0b57d0` | Main color |
| `zIndex` | `data-z-index` | `2147483000` | z-index |
| `features` | `data-features` | all | Which features to show. In the data attribute, comma-separated |
| `statementUrl` | `data-statement-url` | – | Link to your accessibility statement: a page or a document (a `.pdf` link is marked "(PDF)") |
| `statementTarget` | `data-statement-target` | – | e.g. `'_blank'`: opens in a new tab, with `rel="noopener noreferrer"` and an "opens in a new tab" hint for screen readers |
| `statement` | – | – | Built-in statement shown inside the menu: `{ organization, coordinator: {name, phone, email}, updated, intro, extraHtml }` |
| `persist` | `data-persist` | `true` | Remember the visitor's settings across pages (localStorage) |
| `storageKey` | `data-storage-key` | `'mashlom-a11y'` | localStorage key |
| `hotkey` | `data-hotkey` | – | Keyboard shortcut to open the menu, e.g. `'alt+shift+a'` |
| `showButton` | `data-show-button` | `true` | `false` hides the built-in button (use with `trigger`) |
| `trigger` | `data-trigger` | – | Selector of your own button that opens the menu |
| `icon` | – | – | SVG markup replacing the default icon |
| `css` | – | – | Extra CSS injected into the widget |
| `nonce` | `data-nonce` | – | CSP nonce. Only needed in old browsers without constructable stylesheets |
| `onChange` | – | – | Callback that receives the new state |
| `autoInit` | `data-auto-init` | `true` | `false` disables auto-init (script tag only) |

### Features

| ID | Feature |
|---|---|
| `fontSize` | Increase/decrease text size, 80%–200%. Works on px- and em-based sites too |
| `contrastDark` / `contrastLight` | Dark / light high contrast |
| `invert` | Invert colors. Images and videos keep their original colors |
| `grayscale` | Grayscale |
| `links` | Highlight links |
| `headings` | Highlight headings |
| `readableFont` | Readable font. Icon fonts are not affected |
| `textSpacing` | Text spacing, using the WCAG 1.4.12 values |
| `stopAnimations` | Stop animations and transitions, including autoplaying video |
| `bigCursor` | Big mouse cursor |
| `focus` | Strong focus highlight |
| `readingGuide` | Reading guide that follows the mouse |
| `altText` | Show the image description (alt) on hover |

For example, to show only some features: `features: ['fontSize', 'contrastDark', 'links']`.

### The accessibility statement link

There are two ways to show the statement from the menu:

- **Your own statement (a page or a PDF):** `statementUrl`. The menu shows an "Accessibility statement" link in its footer. A link to a PDF reads "Accessibility statement (PDF)".
  ```js
  MashlomA11y.init({ statementUrl: '/files/accessibility-statement.pdf', statementTarget: '_blank' });
  ```
- **The built-in statement:** `statement: { organization, coordinator: { name, phone, email }, updated }`. The menu shows it in a view of its own.

Without either option the menu has no statement link.

### Keyboard

The menu is a modal dialog (`role="dialog"`, `aria-modal="true"`). Enter or Space on the button opens it and moves focus to its title. Tab and Shift+Tab move around inside the menu, wrapping at the ends. Escape or the close button closes it and returns focus to the button. A click outside the menu also closes it.

## 4. Customizing the look

The widget runs inside a Shadow DOM, so the site's CSS doesn't affect it and its CSS doesn't affect the site. There are three intended ways to change how it looks.

**A. CSS custom properties**, set in your site's CSS:

```css
mashlom-a11y {
  --mla-primary: #7b1fa2;        /* main color */
  --mla-on-primary: #fff;        /* text color on the main color */
  --mla-button-size: 52px;
  --mla-button-radius: 12px;     /* 50% = circle */
  --mla-button-bg: #000;
  --mla-button-color: #ff0;
  --mla-button-border: 2px solid #fff;
  --mla-button-shadow: none;
  --mla-offset-x: 24px;
  --mla-offset-y: 90px;
  --mla-panel-width: 400px;
  --mla-panel-bg: #fff;
  --mla-panel-text: #1b1b1f;
  --mla-muted-text: #474c55;
  --mla-tile-bg: #f2f4f7;
  --mla-border-color: #c4cad3;
  --mla-radius: 14px;
  --mla-font-family: "Assistant", Arial, sans-serif;
}
```

**B. `::part()`**, for full control over individual elements:

```css
mashlom-a11y::part(trigger) { border-radius: 8px; width: 40px; height: 40px; }
mashlom-a11y::part(panel) { box-shadow: none; }
```

Available parts: `root`, `trigger`, `trigger-icon`, `badge`, `panel`, `header`, `close`, `content`, `font-size`, `font-button`, `tile`, `tile-<id>` (e.g. `tile-links`), `footer`, `reset`, `statement-link`, `statement`, `reading-guide`, `tooltip`.

**C. The `css` option**, to inject CSS straight into the Shadow DOM:

```js
MashlomA11y.init({ css: '.tile { min-height: 60px; } .title { font-size: 20px; }' });
```

**Your own button:** to use a button that already exists in your site's design, set `showButton: false, trigger: '#my-a11y-button'`.

## 5. API

```js
MashlomA11y.init({...});                  // init, or re-init with new options
MashlomA11y.open();  MashlomA11y.close();  MashlomA11y.toggle();
MashlomA11y.isOpen();
MashlomA11y.setLang('en');                // switch the menu's language, keeping the settings
MashlomA11y.set('fontStep', 3);           // 130%  (range: -2 to 10, in 10% steps)
MashlomA11y.set('contrast', 'dark');      // 'none' | 'dark' | 'light' | 'invert'
MashlomA11y.set({ links: true, headings: true });
MashlomA11y.getState();
MashlomA11y.reset();                      // restore the site to its original state
const off = MashlomA11y.on('change', (state) => {});   // also 'open' and 'close'. off() unsubscribes
MashlomA11y.destroy();                    // remove the widget and undo every change
MashlomA11y.version;
```

State keys: `fontStep`, `contrast`, `grayscale`, `links`, `headings`, `readableFont`, `textSpacing`, `stopAnimations`, `bigCursor`, `focus`, `readingGuide`, `altText`.

## 6. ⚠️ Important: the widget alone is not enough for legal compliance

Under **Regulation 35A** of the Israeli Equal Rights for Persons with Disabilities (Service Accessibility Adjustments) Regulations, 2013, the website itself must meet **Israeli Standard SI 5568** (based on WCAG 2.0) at **level AA**. An accessibility widget on its own does **not** make a site accessible and does not satisfy the regulation. You still need:

- Text alternatives (`alt`) for images and a correct heading structure (`h1`–`h6`). Per Appendix D of the standard, SC 2.4.10 is level AA.
- Full keyboard operation with a visible focus indicator.
- Sufficient color contrast by default.
- Labels (`label`) for form fields and accessible error messages.
- Captions for videos, per Regulation 35D.
- An **accessibility statement** in a prominent place on the site, per **Regulation 35E**. It lists the accessibility adjustments made, the accessibility coordinator's details and ways to get in touch. You can link to an existing page with `statementUrl`, or show a statement inside the menu with `statement`. The site owner is responsible for its content.

This section is general information, not legal advice. The full texts of the regulations and the standard are in the [`docs/`](https://github.com/mashlom/accessability/tree/main/docs) folder of the repository.

## 7. Known limitations

- Text size: if an element changes its font size through a class added while scaling is active (e.g. `.active { font-size: 20px }`), the change won't take effect until reset.
- Content inside `iframe`s and inside other components' Shadow DOM is not affected.
- "Stop animations" stops CSS animations and autoplaying video. It does not stop JavaScript-driven carousels or GIFs.
- In contrast modes, background images and gradients stay, and the text above them gets a solid background.
- Requires modern browsers (Chrome/Edge 90+, Firefox 90+, Safari 15.4+).

---

# Part 2 – Development and contributing

## 1. Setting up the environment

Requirements: **Node.js 18+** and git.

```bash
git clone https://github.com/mashlom/accessability.git
cd accessability
npm install
npx playwright install      # downloads the test browsers (Chromium, Firefox, WebKit). Once per machine
npm test                    # all tests must pass before you start
```

### Running the demo page

[`demo/index.html`](demo/index.html) loads `../src/mashlom-a11y.js` directly, so no build is needed. You can open it in a browser by double-clicking it. To also test saved settings across reloads, run a local server:

```bash
npx http-server . -p 8080 -c-1     # then browse to http://localhost:8080/demo/
```

After any change in `src/`, just reload the page.

## 2. Repository layout

```
src/mashlom-a11y.js     The whole library: one UMD file, no dependencies. Also the npm entry (main)
src/mashlom-a11y.d.ts   TypeScript types (package.json "types"). Update it with every option or API change
dist/                   Build output (minified). In .gitignore, built automatically before publish
demo/index.html         Demo page, also the main test fixture
test/a11y.spec.js       Playwright tests
test/fixtures/          Test pages: hostile CSS, customization, external trigger (headless)
docs/                   The Israeli regulations and SI 5568 (source of the requirements)
playwright.config.js    Runs on Chromium, Firefox, WebKit
scripts/sync-version.js Syncs the version number into the source during `npm version`
README.md / README.he.md  English (shown on npm) / Hebrew documentation
```

## 3. Architecture and invariants you must not break

The core requirement: **as long as the visitor hasn't activated anything, the site must behave exactly as without the library**, and **reset must restore it exactly to its original state**. Every code change must keep these invariants:

| Invariant | How it's implemented |
|---|---|
| The widget never touches `<body>` | The `<mashlom-a11y>` element is appended as the last child of `<html>` (`attachHost`). A MutationObserver on `<html>` re-attaches it if a framework removes it |
| CSS isolation | UI lives in a Shadow DOM (`WIDGET_CSS`). The host has inline `all: initial !important`. Customization only goes through `--mla-*` custom properties and `::part()` |
| No page CSS while nothing is active | `buildPageCss(state)` returns an empty string for the default state, and `PageStyle` removes the sheet. The sheet is a constructable stylesheet (`document.adoptedStyleSheets`), with a `<style>` fallback |
| All feature CSS is scoped to `body` | Selectors in `buildPageCss` start with `body`, so they never reach the widget (which lives outside body). The only exception is `filter` on `html` (invert/grayscale), because a filter on the root element does not break `position: fixed` |
| No page listeners unless needed | `applyDomFeatures` adds and removes listeners according to state. "Click outside" listeners exist only while the menu is open |
| Exact restore of text scaling | `TextScaler` records each element's original `style` attribute and restores it exactly, including removing the attribute if it didn't exist. New content is measured after temporarily restoring its ancestors to their original values, to avoid compounding. Measuring runs with transitions disabled (`withoutTransitions`) |
| One global only | `window.MashlomA11y`. The file is UMD and also loads under CommonJS |

### Pitfalls we have already hit

- **Chromium syncs the `style` attribute lazily.** After changes through `el.style`, calling `removeAttribute('style')` before anything has read the attribute leaves `style=""` behind. That's why `restoreEl` calls `getAttribute('style')` first. Don't remove it.
- **`transition: all` on the site** makes `getComputedStyle` return intermediate values. Every size measurement must run inside `withoutTransitions`.
- **In Firefox, an overflowing scroll container becomes a Tab stop.** This is correct, accessible behavior, and the tests account for it. The menu's focus trap (`containTab`) therefore wraps only when no control comes before/after the focused element in document order; it never assumes that its own list of controls is every Tab stop.
- **`setLang` rebuilds the shadow markup** (`build()`), so never keep references to elements inside the shadow root outside `this.els`, and never add listeners to them. Listeners belong on the shadow root (`mount()`).
- **Never use `body *` with `filter` or `transform`.** They create a new containing block and break the site's `position: fixed` elements.
- Code in `src/` must run directly in the browser without a build, as ES2018 or lower (`var`/`function` and prototypes, no `?.` or `??`). Don't add runtime dependencies.

## 4. Tests

```bash
npm test                                         # all tests, in all three browsers, against src/
npm run test:dist                                # build, then the same tests against the minified file
npx playwright test --project=chromium           # one browser only (fast)
npx playwright test -g "keyboard"                # a test by name
npx playwright test --headed --project=chromium  # with a visible browser window
```

How the tests work:

- **No server.** The tests serve the repository files from a fake origin (`http://mla.test`) via `page.route`.
- `?baseline` in the demo URL strips the library tags from the HTML (those marked `data-mla-demo`). That's how "without the library" is compared to "with the library".
- `snapshot()` collects the DOM, **every** computed style property of every element, positions, stylesheets and globals. `diff()` must return empty.
- Tests every change must pass: `idle: loading the library changes nothing`, `all features on, then reset: page is restored exactly`, `destroy() removes the widget and undoes every change`.

When you add a feature or fix a bug, add a test in `test/a11y.spec.js`. If the edge case needs specific site CSS, add it to `demo/index.html` or to a new fixture in `test/fixtures/`.

## 5. Adding a new feature: checklist

1. `DEFAULT_STATE`: a new key with its default value (usually `false`).
2. `TILES`: a new tile, `{ id, key, icon }`.
3. `ICONS`: a 24×24 SVG icon (stroke, `currentColor`).
4. `I18N.he` and `I18N.en`: the tile's label.
5. If the feature is CSS only: a new branch in `buildPageCss`, with selectors starting with `body`.
6. If it needs JS (listeners, DOM): add enabling and cleanup in `applyDomFeatures`, and add the key to the `domAffecting` condition in `setState`.
7. Make sure both `reset()` and `destroy()` fully undo the feature.
8. A test in `test/a11y.spec.js`. Also add the tile to the `tiles` list in the "all features on, then reset" test.
9. Update the features table in both READMEs.

## 6. Workflow and contributing

1. Branch off `main`, e.g. `feature/<name>` or `fix/<name>`. Don't work directly on `main`.
2. Make the change and add tests.
3. Run `npm test`. All tests in all three browsers must pass.
4. Run the demo in a browser and check by hand: keyboard (Tab, Enter, Escape), narrow screen (mobile), RTL and LTR.
5. Push and open a Pull Request to `main`, describing what changed and how it was tested.
6. Keep both READMEs (`README.md` in English and `README.he.md` in Hebrew) in sync.

## 7. Publishing a release to npm

The package is published as [`@mashlom.me/a11y`](https://www.npmjs.com/package/@mashlom.me/a11y) under the `mashlom.me` organization on npmjs.com. The npm page shows this `README.md`, as it was at the time of the published version. A README change appears on npm only after a new version is published.

### Permissions (one time)

- An npmjs.com user with two-factor authentication (2FA).
- Membership in the `mashlom.me` organization with publish rights. Organization owners add members at `https://www.npmjs.com/settings/mashlom.me/members`.
- Check: `npm whoami` shows your user, and `npm org ls mashlom.me` lists the organization members.

### Publishing

Run from an up-to-date `main`, after the PR is merged:

```bash
git checkout main && git pull
npm test                          # make sure everything passes

# Bump the version (semver). This updates package.json and VERSION in src/mashlom-a11y.js
# (via scripts/sync-version.js), and creates a commit and a git tag. The working tree must be clean
npm version patch                 # bug fix:                       1.0.0 -> 1.0.1
npm version minor                 # new feature, backward-compatible: 1.0.0 -> 1.1.0
npm version major                 # breaking change:               1.0.0 -> 2.0.0

npm login                         # if needed
npm publish                       # prepublishOnly runs the build and the tests before uploading
git push --follow-tags            # push the commit and the tag
```

- **The one-time password (OTP) expires before the tests finish.** `npm publish` runs the build and the tests (about a minute) before it uploads, and only then asks for the OTP, so a code passed with `--otp` is usually stale by then. Run them first, then publish without running them again:
  ```bash
  npm run build && npm test
  npm publish --ignore-scripts --otp=<code from your authenticator>
  ```
- `publishConfig.access: "public"` in package.json makes sure the package is published as public.
- Only `src/`, `dist/`, the READMEs and `LICENSE` go into the package (per the `files` field). Check what will be included with `npm pack --dry-run`.
- After publishing, the version is available on jsDelivr within minutes. URLs with `@1` update automatically, sometimes with a delay of up to 12 hours because of caching. To refresh immediately: `https://purge.jsdelivr.net/npm/@mashlom.me/a11y@1/dist/mashlom-a11y.min.js`.
- A version published to npm cannot be changed. If a broken version was published, publish a fixed patch version right away (`npm deprecate` can mark the broken version).
- **Breaking change** = any change that forces existing sites to change code or CSS: renaming an option, CSS custom property, part or API, or changing default behavior. In that case, bump the major version.

## License

MIT. See [LICENSE](LICENSE).
