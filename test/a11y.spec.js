// @ts-check
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://mla.test';

/** Serve the repo from a fake origin. `?baseline` strips the library tags from the demo. */
async function serve(page) {
  await page.route(`${ORIGIN}/**`, async (route) => {
    const url = new URL(route.request().url());
    let pathname = decodeURIComponent(url.pathname);
    // MLA_DIST=1 runs the whole suite against the minified build.
    if (process.env.MLA_DIST && pathname === '/src/mashlom-a11y.js') pathname = '/dist/mashlom-a11y.min.js';
    const file = path.join(ROOT, pathname);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      return route.fulfill({ status: 404, body: 'not found' });
    }
    let body = fs.readFileSync(file);
    let contentType = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream';
    if (url.searchParams.has('baseline') && file.endsWith('.html')) {
      body = Buffer.from(body.toString('utf8').replace(/<script data-mla-demo[\s\S]*?<\/script>\s*/g, ''));
    }
    return route.fulfill({ status: 200, body, contentType });
  });
}

const DEMO = `${ORIGIN}/demo/index.html`;
const BASELINE = `${DEMO}?baseline`;

async function hostReady(page) {
  await page.waitForFunction(() => {
    const h = document.querySelector('mashlom-a11y');
    return h && h.shadowRoot && h.shadowRoot.querySelector('.panel');
  });
}

/** Locators inside the widget's shadow root (Playwright pierces open shadow roots). */
const w = {
  trigger: (page) => page.locator('mashlom-a11y .trigger'),
  panel: (page) => page.locator('mashlom-a11y .panel'),
  tile: (page, id) => page.locator(`mashlom-a11y [data-tile="${id}"]`),
  action: (page, a) => page.locator(`mashlom-a11y [data-action="${a}"]`),
};

/**
 * Snapshot of everything the page could observe: DOM, every computed style
 * property of every element, layout boxes, stylesheets, globals.
 */
async function snapshot(page) {
  await page.mouse.move(1, 400);
  return page.evaluate(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    for (const a of document.getAnimations()) {
      if (a.constructor.name === 'CSSTransition') a.finish();
      else { a.pause(); a.currentTime = 0; }
    }
    const host = document.querySelector('mashlom-a11y');
    if (host && host.shadowRoot && host.shadowRoot.activeElement) host.shadowRoot.activeElement.blur();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();

    const els = [document.documentElement, ...document.body.querySelectorAll('*'), document.body];
    const styles = {};
    els.forEach((el, i) => {
      const cs = getComputedStyle(el);
      const out = {};
      for (let k = 0; k < cs.length; k++) out[cs[k]] = cs.getPropertyValue(cs[k]);
      const r = el.getBoundingClientRect();
      out['@rect'] = [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100).join(',');
      for (const pseudo of ['::before', '::after']) {
        const ps = getComputedStyle(el, pseudo);
        out[pseudo] = ['content', 'font-family', 'font-size', 'color', 'background-color'].map((p) => ps.getPropertyValue(p)).join('|');
      }
      styles[`${i}:${el.localName}#${el.id}`] = out;
    });
    return {
      body: document.body.outerHTML,
      htmlAttrs: [...document.documentElement.attributes].map((a) => `${a.name}=${a.value}`).join(' '),
      headNonScript: [...document.head.children].filter((c) => c.localName !== 'script').map((c) => c.outerHTML).join('\n'),
      styleSheets: document.styleSheets.length,
      adopted: document.adoptedStyleSheets ? document.adoptedStyleSheets.length : 0,
      scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
      styles,
    };
  });
}

function diff(a, b) {
  const out = [];
  for (const key of ['body', 'htmlAttrs', 'headNonScript', 'styleSheets', 'adopted']) {
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) out.push(`${key} differs`);
  }
  if (a.scroll.join() !== b.scroll.join()) out.push(`scroll ${a.scroll} vs ${b.scroll}`);
  const keys = new Set([...Object.keys(a.styles), ...Object.keys(b.styles)]);
  for (const el of keys) {
    const x = a.styles[el] || {};
    const y = b.styles[el] || {};
    for (const p of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (x[p] !== y[p]) out.push(`${el} ${p}: ${x[p]} -> ${y[p]}`);
    }
  }
  return out;
}

test.beforeEach(async ({ page }) => {
  await serve(page);
});

test('idle: loading the library changes nothing on the page', async ({ page }) => {
  await page.goto(BASELINE);
  const before = await snapshot(page);
  const baseGlobals = await page.evaluate(() => Object.keys(window));

  await page.goto(DEMO);
  await hostReady(page);
  const after = await snapshot(page);
  const globals = await page.evaluate(() => Object.keys(window));

  expect(diff(before, after)).toEqual([]);
  // Only the library global (and the demo's optional config object) are added.
  expect(globals.filter((g) => !baseGlobals.includes(g)).sort()).toEqual(['MashlomA11y', 'MashlomA11yConfig']);
  // The widget lives outside <body>.
  expect(await page.evaluate(() => document.querySelector('mashlom-a11y').parentNode === document.documentElement)).toBe(true);
});

test('idle: no listeners are left on the page while nothing is active', async ({ page }) => {
  await page.addInitScript(() => {
    const log = (window.__mlaListeners = []);
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    const isPage = (t) => t === window || t === document || t === document.documentElement || t === document.body;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
      if (isPage(this) && /mashlom-a11y/.test(new Error().stack || '')) log.push({ type, fn, on: true });
      return add.call(this, type, fn, opts);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, opts) {
      const e = log.find((x) => x.type === type && x.fn === fn && x.on);
      if (e) e.on = false;
      return remove.call(this, type, fn, opts);
    };
  });
  await page.goto(DEMO);
  await hostReady(page);
  const active = await page.evaluate(() => window.__mlaListeners.filter((x) => x.on).map((x) => x.type));
  expect(active).toEqual([]);
});

test('all features on, then reset: page is restored exactly', async ({ page }) => {
  await page.goto(BASELINE);
  await page.click('#add-item');
  const before = await snapshot(page);

  await page.goto(DEMO);
  await hostReady(page);
  await w.trigger(page).click();
  await expect(w.panel(page)).toBeVisible();
  for (let i = 0; i < 3; i++) await w.action(page, 'font-inc').click();
  const tiles = ['contrastDark', 'grayscale', 'links', 'headings', 'readableFont', 'textSpacing', 'stopAnimations', 'bigCursor', 'focus', 'readingGuide', 'altText'];
  for (const id of tiles) {
    await w.tile(page, id).click();
    await expect(w.tile(page, id)).toHaveAttribute('aria-pressed', 'true');
  }
  // Content added while features are active.
  await page.evaluate(() => document.getElementById('add-item').click());
  await w.tile(page, 'invert').click(); // switches contrast group to invert
  await expect(w.tile(page, 'contrastDark')).toHaveAttribute('aria-pressed', 'false');
  await w.action(page, 'reset').click();
  for (const id of tiles) await expect(w.tile(page, id)).toHaveAttribute('aria-pressed', 'false');
  await w.action(page, 'close').click();

  const after = await snapshot(page);
  expect(diff(before, after)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('mashlom-a11y'))).toBeNull();
});

test('text size scales px, em, rem and % text, including px line-heights', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  const ids = ['hero-title', 'hero-text', 'para-rem', 'inline-link', 'tiny', 'card-title', 'card-text', 'footer', 'nav-about'];
  const read = () => page.evaluate((ids) => ids.map((id) => {
    const cs = getComputedStyle(document.getElementById(id));
    return { id, fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight) };
  }), ids);
  const base = await read();
  await w.trigger(page).click();
  await w.action(page, 'font-inc').click();
  await w.action(page, 'font-inc').click(); // 120%
  // Read immediately: `a { transition: all .4s }` must not delay the change.
  const scaled = await read();
  for (let i = 0; i < ids.length; i++) {
    expect(scaled[i].fs, ids[i]).toBeCloseTo(base[i].fs * 1.2, 1);
    expect(scaled[i].lh, ids[i]).toBeCloseTo(base[i].lh * 1.2, 0);
  }
  await expect(page.locator('mashlom-a11y .font-value')).toHaveText('120%');
});

test('text size: content added later is scaled from its natural size (no compounding)', async ({ page }) => {
  await page.goto(BASELINE);
  await page.click('#add-item');
  const natural = await page.evaluate(() => {
    const item = document.querySelector('#dynamic-area .item');
    const cs = getComputedStyle(item);
    return { fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight), small: parseFloat(getComputedStyle(item.querySelector('small')).fontSize) };
  });

  await page.goto(DEMO);
  await hostReady(page);
  await page.evaluate(() => MashlomA11y.set('fontStep', 5)); // 150%
  await page.click('#add-item');
  await page.click('#add-item');
  const got = await page.evaluate(() => [...document.querySelectorAll('#dynamic-area .item')].map((item) => {
    const cs = getComputedStyle(item);
    return { fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight), small: parseFloat(getComputedStyle(item.querySelector('small')).fontSize) };
  }));
  for (const g of got) {
    expect(g.fs).toBeCloseTo(natural.fs * 1.5, 1);
    expect(g.lh).toBeCloseTo(natural.lh * 1.5, 0);
    expect(g.small).toBeCloseTo(natural.small * 1.5, 1);
  }
});

test('keyboard: open with Enter, focus moves into dialog, Escape closes and returns focus', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  const trigger = w.trigger(page);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(w.panel(page)).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('mashlom-a11y .title')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(w.action(page, 'close')).toBeFocused();
  // Firefox adds an overflowing scroll container as its own tab stop; allow one.
  await page.keyboard.press('Tab');
  if (!(await w.action(page, 'font-dec').evaluate((el) => el.getRootNode().activeElement === el))) await page.keyboard.press('Tab');
  await expect(w.action(page, 'font-dec')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(w.panel(page)).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('panel closes on outside click; tiles are toggle buttons with aria-pressed', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  await w.trigger(page).click();
  const tile = w.tile(page, 'links');
  await expect(tile).toHaveAttribute('aria-pressed', 'false');
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('mashlom-a11y [role="status"]')).toHaveText('הדגשת קישורים: מופעל');
  await page.mouse.click(640, 300);
  await expect(w.panel(page)).toBeHidden();
  await expect(page.locator('mashlom-a11y .badge')).toBeVisible();
});

test('settings persist across pages and are applied before first paint', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  await w.trigger(page).click();
  await w.tile(page, 'contrastDark').click();
  await page.reload();
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(0, 0, 0)');
  await hostReady(page);
  await w.trigger(page).click();
  await expect(w.tile(page, 'contrastDark')).toHaveAttribute('aria-pressed', 'true');
  await w.action(page, 'reset').click();
  expect(await page.evaluate(() => localStorage.getItem('mashlom-a11y'))).toBeNull();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(246, 243, 238)');
});

test('invert/grayscale keep fixed elements fixed and re-invert the widget', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  await page.evaluate(() => MashlomA11y.set({ contrast: 'invert', grayscale: true }));
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForFunction(() => window.scrollY > 500);
  const headerTop = await page.evaluate(() => document.querySelector('.site-header').getBoundingClientRect().top);
  expect(headerTop).toBe(0);
  const box = await w.trigger(page).boundingBox();
  expect(Math.round(box.y + box.height)).toBe(720 - 16);
  expect(await page.evaluate(() => document.querySelector('mashlom-a11y').hasAttribute('data-invert'))).toBe(true);
});

test('stop animations pauses CSS animations', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  await page.evaluate(() => MashlomA11y.set('stopAnimations', true));
  await page.waitForTimeout(50);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  expect(running).toBe(0);
});

test('image descriptions tooltip shows alt text', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  await page.evaluate(() => MashlomA11y.set('altText', true));
  await page.hover('#img-alt');
  await expect(page.locator('mashlom-a11y .tooltip')).toHaveText('שקיעה מעל הים');
  await page.hover('#img-noalt');
  await expect(page.locator('mashlom-a11y .tooltip')).toHaveText('לתמונה זו אין תיאור טקסטואלי');
});

test('accessibility statement view renders the configured details', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  await w.trigger(page).click();
  await w.action(page, 'statement').click();
  const view = page.locator('mashlom-a11y .statement-view');
  await expect(view).toBeVisible();
  await expect(view).toContainText('ישראל ישראלי');
  await expect(view).toContainText('03-1234567');
  await expect(view).toContainText('ת"י 5568');
  await w.action(page, 'back').click();
  await expect(view).toBeHidden();
});

test('isolation: hostile page CSS cannot break or hide the widget', async ({ page }) => {
  await page.goto(`${ORIGIN}/test/fixtures/hostile.html`);
  await hostReady(page);
  const trigger = w.trigger(page);
  await expect(trigger).toBeVisible();
  const box = await trigger.boundingBox();
  expect(Math.round(box.width)).toBe(44);
  expect(Math.round(box.height)).toBe(44);
  const bg = await trigger.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(11, 87, 208)');
  await trigger.click();
  await expect(w.panel(page)).toBeVisible();
  const tileBox = await w.tile(page, 'links').boundingBox();
  expect(tileBox.height).toBeGreaterThan(60);
  expect(tileBox.height).toBeLessThan(140);
  // The page's own content is untouched.
  expect(await page.evaluate(() => document.body.outerHTML.includes('style='))).toBe(false);
});

test('customisation: CSS variables, ::part(), position, statement URL and hotkey', async ({ page }) => {
  await page.goto(`${ORIGIN}/test/fixtures/custom.html`);
  await hostReady(page);
  const trigger = w.trigger(page);
  const box = await trigger.boundingBox();
  expect(Math.round(box.width)).toBe(60);
  expect(Math.round(box.y)).toBe(16); // top
  expect(Math.round(1280 - (box.x + box.width))).toBe(30); // right offset from --mla-offset-x
  const style = await trigger.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, r: getComputedStyle(el).borderTopLeftRadius }));
  expect(style).toEqual({ bg: 'rgb(200, 0, 0)', r: '4px' });
  await page.keyboard.press('Alt+Shift+KeyA');
  await expect(w.panel(page)).toBeVisible();
  await expect(page.locator('mashlom-a11y a.statement-link')).toHaveAttribute('href', '/accessibility');
});

test('own trigger, English, feature subset', async ({ page }) => {
  await page.goto(`${ORIGIN}/test/fixtures/headless.html`);
  await hostReady(page);
  await expect(w.trigger(page)).toHaveCount(0);
  await page.click('#my-trigger');
  await expect(w.panel(page)).toBeVisible();
  await expect(page.locator('#my-trigger')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('mashlom-a11y .tile')).toHaveCount(2);
  await expect(page.locator('mashlom-a11y .title')).toHaveText('Accessibility menu');
  await page.click('#my-trigger');
  await expect(w.panel(page)).toBeHidden();
});

test('destroy() removes the widget and undoes every change', async ({ page }) => {
  await page.goto(BASELINE);
  const before = await snapshot(page);
  await page.goto(DEMO);
  await hostReady(page);
  await page.evaluate(() => MashlomA11y.set({ fontStep: 4, contrast: 'light', links: true, textSpacing: true }));
  await page.evaluate(() => MashlomA11y.destroy());
  expect(await page.locator('mashlom-a11y').count()).toBe(0);
  const after = await snapshot(page);
  expect(diff(before, after)).toEqual([]);
});

test('focus stays in the open menu: Tab and Shift+Tab wrap, Escape leaves and returns focus', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  const trigger = w.trigger(page);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(w.panel(page)).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('mashlom-a11y .title')).toBeFocused();
  // Shift+Tab from the start goes to the last control, not to the page or the trigger
  await page.keyboard.press('Shift+Tab');
  const last = w.action(page, 'statement');
  await expect(last).toBeFocused();
  // Tab from the last control comes back to the first
  await page.keyboard.press('Tab');
  await expect(w.action(page, 'close')).toBeFocused();
  // walking forward through everything never leaves the panel
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement && document.activeElement.localName)).toBe('mashlom-a11y');
  }
  await expect(w.panel(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(w.panel(page)).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('setLang switches texts, lang and dir, keeps the settings and an open panel; unknown languages fall back to English', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  const root = page.locator('mashlom-a11y .root');
  await expect(root).toHaveAttribute('lang', 'he');
  await w.trigger(page).click();
  await w.tile(page, 'links').click();
  await page.evaluate(() => MashlomA11y.setLang('en'));
  await expect(root).toHaveAttribute('lang', 'en');
  await expect(root).toHaveAttribute('dir', 'ltr');
  await expect(w.panel(page)).toBeVisible();
  await expect(page.locator('mashlom-a11y .title')).toHaveText('Accessibility menu');
  await expect(w.trigger(page)).toHaveAttribute('aria-label', 'Open accessibility menu');
  await expect(w.trigger(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(w.tile(page, 'links')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => MashlomA11y.getState().links)).toBe(true);
  // a language without built-in texts: English, and the lang attribute says so
  await page.evaluate(() => MashlomA11y.setLang('ru'));
  await expect(root).toHaveAttribute('lang', 'en');
  await expect(page.locator('mashlom-a11y .title')).toHaveText('Accessibility menu');
  // ...unless the site gives that language's texts
  await page.evaluate(() => MashlomA11y.setLang('ru', { title: 'Меню доступности' }));
  await expect(root).toHaveAttribute('lang', 'ru');
  await expect(page.locator('mashlom-a11y .title')).toHaveText('Меню доступности');
  await page.evaluate(() => MashlomA11y.setLang('he', null));
  await expect(root).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('mashlom-a11y .title')).toHaveText('תפריט נגישות');
  // the rebuilt panel still works
  await w.action(page, 'close').click();
  await expect(w.panel(page)).toBeHidden();
});

test('statement link: a URL opens in a new tab safely and says it is a PDF', async ({ page }) => {
  await page.goto(DEMO);
  await hostReady(page);
  await page.evaluate(() => MashlomA11y.init({ statementUrl: '/files/accessibility-statement.pdf?v=2', statementTarget: '_blank' }));
  await hostReady(page);
  await w.trigger(page).click();
  const link = page.locator('mashlom-a11y a.statement-link');
  await expect(link).toHaveAttribute('href', '/files/accessibility-statement.pdf?v=2');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toHaveText('הצהרת נגישות (PDF), נפתח בלשונית חדשה');
  await expect(link.locator('.sr-only')).toHaveText(', נפתח בלשונית חדשה');
  // reachable by keyboard: it is the last control of the menu
  await page.locator('mashlom-a11y .title').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(link).toBeFocused();
  // an HTML page in the same tab: no PDF mark, no new-tab hint, no rel
  await page.evaluate(() => MashlomA11y.init({ statementUrl: '/accessibility' }));
  await hostReady(page);
  await expect(link).toHaveText('הצהרת נגישות');
  expect(await link.getAttribute('rel')).toBeNull();
  // and without any statement there is no link at all
  await page.evaluate(() => MashlomA11y.init({}));
  await hostReady(page);
  await expect(page.locator('mashlom-a11y .statement-link')).toHaveCount(0);
});
