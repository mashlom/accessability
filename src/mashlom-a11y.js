/*!
 * mashlom-a11y v1.0.1
 * Accessibility toolbar for websites (Hebrew / RTL first).
 * https://github.com/  (MIT License)
 *
 * Design principles:
 *  1. Zero footprint while idle: until the visitor turns a feature on, the page's
 *     DOM, CSS and behaviour are untouched. The widget lives in a Shadow DOM, is
 *     mounted outside <body>, and its host element is locked with inline
 *     `all: initial !important`, so neither side's CSS can leak into the other.
 *  2. Fully reversible: every change made to the page is recorded and undone
 *     exactly on reset (inline styles are restored to their original text).
 *  3. Customisable: CSS custom properties (--mla-*), ::part() selectors, a `css`
 *     option injected into the shadow root, and JS options.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(root, false);
  } else {
    root.MashlomA11y = factory(root, true);
  }
})(typeof window !== 'undefined' ? window : this, function (win, isScriptTag) {
  'use strict';

  var VERSION = '1.0.1';
  var HAS_DOM = typeof document !== 'undefined' && typeof win !== 'undefined' && !!win;
  var TAG = 'mashlom-a11y';
  var HTML_NS = 'http://www.w3.org/1999/xhtml';
  var CURRENT_SCRIPT = HAS_DOM ? document.currentScript : null;

  // ---------------------------------------------------------------------------
  // Constants
  // ---------------------------------------------------------------------------

  var FONT_STEP = 0.1;
  var FONT_MIN = -2; // 80%
  var FONT_MAX = 10; // 200%

  var DEFAULT_STATE = Object.freeze({
    fontStep: 0,
    contrast: 'none', // 'none' | 'dark' | 'light' | 'invert'
    grayscale: false,
    links: false,
    headings: false,
    readableFont: false,
    textSpacing: false,
    stopAnimations: false,
    bigCursor: false,
    focus: false,
    readingGuide: false,
    altText: false
  });

  var CONTRAST_VALUES = ['none', 'dark', 'light', 'invert'];

  // Panel tiles: id -> how it maps to state.
  var TILES = [
    { id: 'contrastDark', key: 'contrast', value: 'dark', icon: 'contrastDark' },
    { id: 'contrastLight', key: 'contrast', value: 'light', icon: 'contrastLight' },
    { id: 'invert', key: 'contrast', value: 'invert', icon: 'invert' },
    { id: 'grayscale', key: 'grayscale', icon: 'grayscale' },
    { id: 'links', key: 'links', icon: 'links' },
    { id: 'headings', key: 'headings', icon: 'headings' },
    { id: 'readableFont', key: 'readableFont', icon: 'readableFont' },
    { id: 'textSpacing', key: 'textSpacing', icon: 'textSpacing' },
    { id: 'stopAnimations', key: 'stopAnimations', icon: 'stopAnimations' },
    { id: 'bigCursor', key: 'bigCursor', icon: 'bigCursor' },
    { id: 'focus', key: 'focus', icon: 'focus' },
    { id: 'readingGuide', key: 'readingGuide', icon: 'readingGuide' },
    { id: 'altText', key: 'altText', icon: 'altText' }
  ];

  var ALL_FEATURES = ['fontSize'].concat(TILES.map(function (t) { return t.id; }));

  var POSITIONS = ['bottom-left', 'bottom-right', 'top-left', 'top-right', 'middle-left', 'middle-right'];

  var I18N = {
    he: {
      dir: 'rtl',
      trigger: 'פתיחת תפריט נגישות',
      title: 'תפריט נגישות',
      close: 'סגירת תפריט הנגישות',
      fontSize: 'גודל טקסט',
      fontIncrease: 'הגדלת טקסט',
      fontDecrease: 'הקטנת טקסט',
      fontLevel: 'גודל טקסט {x}%',
      contrastDark: 'ניגודיות כהה',
      contrastLight: 'ניגודיות בהירה',
      invert: 'היפוך צבעים',
      grayscale: 'גווני אפור',
      links: 'הדגשת קישורים',
      headings: 'הדגשת כותרות',
      readableFont: 'גופן קריא',
      textSpacing: 'ריווח טקסט',
      stopAnimations: 'עצירת אנימציות',
      bigCursor: 'סמן עכבר גדול',
      focus: 'הדגשת פוקוס',
      readingGuide: 'סרגל קריאה',
      altText: 'תיאור תמונות',
      reset: 'איפוס הגדרות',
      statement: 'הצהרת נגישות',
      pdf: 'PDF',
      newTab: 'נפתח בלשונית חדשה',
      back: 'חזרה לתפריט',
      enabled: '{x}: מופעל',
      disabled: '{x}: כבוי',
      resetDone: 'כל הגדרות הנגישות אופסו',
      imageNoAlt: 'לתמונה זו אין תיאור טקסטואלי',
      imageDecorative: 'תמונה דקורטיבית (ללא תיאור)',
      statementTitle: 'הצהרת נגישות',
      statementIntro: 'אנו רואים חשיבות רבה במתן שירות שוויוני לכלל הגולשים, ופועלים להנגשת האתר בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013, ולתקן הישראלי ת"י 5568 המבוסס על הנחיות WCAG 2.0 ברמה AA.',
      statementWidget: 'באתר מותקן רכיב נגישות, הנפתח בלחיצה על כפתור הנגישות, ומאפשר:',
      statementContact: 'נתקלתם בבעיית נגישות או שיש לכם הצעה לשיפור? נשמח לשמוע. ניתן לפנות לרכז/ת הנגישות:',
      statementName: 'שם',
      statementPhone: 'טלפון',
      statementEmail: 'דוא"ל',
      statementUpdated: 'ההצהרה עודכנה בתאריך: {x}'
    },
    en: {
      dir: 'ltr',
      trigger: 'Open accessibility menu',
      title: 'Accessibility menu',
      close: 'Close accessibility menu',
      fontSize: 'Text size',
      fontIncrease: 'Increase text size',
      fontDecrease: 'Decrease text size',
      fontLevel: 'Text size {x}%',
      contrastDark: 'Dark contrast',
      contrastLight: 'Light contrast',
      invert: 'Invert colors',
      grayscale: 'Grayscale',
      links: 'Highlight links',
      headings: 'Highlight headings',
      readableFont: 'Readable font',
      textSpacing: 'Text spacing',
      stopAnimations: 'Stop animations',
      bigCursor: 'Big cursor',
      focus: 'Highlight focus',
      readingGuide: 'Reading guide',
      altText: 'Image descriptions',
      reset: 'Reset settings',
      statement: 'Accessibility statement',
      pdf: 'PDF',
      newTab: 'opens in a new tab',
      back: 'Back to menu',
      enabled: '{x}: on',
      disabled: '{x}: off',
      resetDone: 'All accessibility settings were reset',
      imageNoAlt: 'This image has no text description',
      imageDecorative: 'Decorative image (no description)',
      statementTitle: 'Accessibility statement',
      statementIntro: 'We are committed to providing equal service to all visitors and are working to make this website accessible in accordance with the Israeli Equal Rights for Persons with Disabilities (Service Accessibility Adjustments) Regulations, 2013, and Israeli Standard SI 5568, based on WCAG 2.0 level AA.',
      statementWidget: 'An accessibility component is installed on this site. Open it with the accessibility button. It provides:',
      statementContact: 'Found an accessibility problem or have a suggestion? Please contact our accessibility coordinator:',
      statementName: 'Name',
      statementPhone: 'Phone',
      statementEmail: 'Email',
      statementUpdated: 'Statement last updated: {x}'
    }
  };

  var DEFAULT_OPTIONS = {
    lang: 'he',
    texts: null,
    position: 'bottom-left',
    offsetX: null,
    offsetY: null,
    buttonSize: null,
    primaryColor: null,
    zIndex: 2147483000,
    features: null, // null = all
    statement: null, // { url } or { organization, coordinator: {name, phone, email}, updated, extraHtml }
    statementUrl: null, // shorthand for statement: { url }
    statementTarget: null, // e.g. '_blank' (adds rel="noopener noreferrer" and an "opens in a new tab" hint)
    persist: true,
    storageKey: 'mashlom-a11y',
    hotkey: null, // e.g. 'alt+shift+a'
    showButton: true,
    trigger: null, // CSS selector or Element of a custom trigger in the page
    icon: null, // SVG markup replacing the default icon
    css: '', // extra CSS injected into the widget's shadow root
    nonce: null, // CSP nonce for the <style> fallback (browsers without constructable stylesheets)
    onChange: null
  };

  // ---------------------------------------------------------------------------
  // Icons (24x24, stroke based, decorative)
  // ---------------------------------------------------------------------------

  function svg(body, extra) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + body + '</svg>';
  }

  var ICONS = {
    access: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="currentColor"><circle cx="12" cy="4.25" r="2.25"/><path d="M20.45 7.55a1.3 1.3 0 0 0-1.6-.92A26.6 26.6 0 0 1 12 7.5c-2.3 0-4.6-.3-6.85-.87a1.3 1.3 0 1 0-.68 2.5c1.6.43 3.25.71 4.93.84v3.2l-1.96 7.6a1.3 1.3 0 1 0 2.52.65L12 15.2l2.04 6.22a1.3 1.3 0 1 0 2.52-.65l-1.96-7.6v-3.2a28.3 28.3 0 0 0 4.93-.84 1.3 1.3 0 0 0 .92-1.58z"/></svg>',
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    contrastDark: svg('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>'),
    contrastLight: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    invert: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M21 3v18H3z" fill="currentColor"/>'),
    grayscale: svg('<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/><path d="M12 20a6 6 0 0 1-6-6c0-4.6 6-11 6-11z" fill="currentColor"/>'),
    links: svg('<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>'),
    headings: svg('<path d="M6 4v16M18 4v16M6 12h12"/>'),
    readableFont: svg('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'),
    textSpacing: svg('<path d="M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3M12 4v4M12 16v4"/>'),
    stopAnimations: svg('<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>'),
    bigCursor: svg('<path d="M5 3l14 7-6.2 2.1L10 18.5z"/>'),
    focus: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/>'),
    readingGuide: svg('<rect x="2" y="9" width="20" height="6" rx="1"/><path d="M5 5h14M5 19h14"/>'),
    altText: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-9 8"/>'),
    reset: svg('<path d="M3 12a9 9 0 1 0 2.64-6.36L3 8.3"/><path d="M3 3v5.3h5.3"/>'),
    statement: svg('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>'),
    back: svg('<path d="M9 6l6 6-6 6"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', ' stroke-width="3"')
  };

  function cursorUrl(fill) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">' +
      '<path d="M7 4l31 22.5-13.6 1.6 8.3 14.6-6.1 3.4-8.2-14.8L7 40z" fill="' + fill + '" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '") 7 4';
  }

  // ---------------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------------

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) {
        if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== undefined) target[k] = src[k];
      }
    }
    return target;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmt(tpl, x) { return String(tpl).replace('{x}', x); }

  /** The built-in language for a requested one: 'he', 'en', 'en-GB' → 'en'; anything without texts → English. */
  function resolveLang(lang) {
    var code = String(lang || DEFAULT_OPTIONS.lang).toLowerCase();
    if (I18N[code]) return code;
    var base = code.split('-')[0];
    if (base === 'iw') base = 'he';
    return I18N[base] ? base : 'en';
  }

  /** True when the URL's path (not its query or hash) ends in .pdf. */
  function isPdfUrl(url) {
    return /\.pdf$/i.test(String(url).split(/[?#]/)[0]);
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  function isPlainObject(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }

  function cssLength(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' || /^\d+(\.\d+)?$/.test(String(v))) return v + 'px';
    return String(v);
  }

  function safeStorage() {
    try {
      var s = win.localStorage;
      var probe = '__mla_probe__';
      s.setItem(probe, '1');
      s.removeItem(probe);
      return s;
    } catch (e) {
      return null;
    }
  }

  function sanitizeState(raw) {
    var s = assign({}, DEFAULT_STATE);
    if (!isPlainObject(raw)) return s;
    var fs = parseInt(raw.fontStep, 10);
    if (!isNaN(fs)) s.fontStep = Math.max(FONT_MIN, Math.min(FONT_MAX, fs));
    if (CONTRAST_VALUES.indexOf(raw.contrast) !== -1) s.contrast = raw.contrast;
    for (var k in DEFAULT_STATE) {
      if (typeof DEFAULT_STATE[k] === 'boolean' && typeof raw[k] === 'boolean') s[k] = raw[k];
    }
    return s;
  }

  function isDefaultState(s) {
    for (var k in DEFAULT_STATE) if (s[k] !== DEFAULT_STATE[k]) return false;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Page stylesheet: added only while something is active, removed otherwise.
  // Uses constructable stylesheets (no DOM node, CSP friendly) with a <style>
  // fallback.
  // ---------------------------------------------------------------------------

  function PageStyle(nonce) {
    this.nonce = nonce;
    this.css = '';
    this.sheet = null;
    this.el = null;
    this.constructable = false;
    try {
      this.constructable = 'adoptedStyleSheets' in document && typeof CSSStyleSheet === 'function' &&
        typeof new CSSStyleSheet().replaceSync === 'function';
    } catch (e) {
      this.constructable = false;
    }
  }

  PageStyle.prototype.set = function (css) {
    if (!css) return this.remove();
    if (css === this.css && this.isAttached()) return;
    this.css = css;
    if (this.constructable) {
      if (!this.sheet) this.sheet = new CSSStyleSheet();
      this.sheet.replaceSync(css);
      if (document.adoptedStyleSheets.indexOf(this.sheet) === -1) {
        document.adoptedStyleSheets = document.adoptedStyleSheets.concat([this.sheet]);
      }
    } else {
      if (!this.el) {
        this.el = document.createElement('style');
        this.el.setAttribute('data-mashlom-a11y', '');
        if (this.nonce) this.el.setAttribute('nonce', this.nonce);
      }
      this.el.textContent = css;
      if (!this.el.isConnected) (document.head || document.documentElement).appendChild(this.el);
    }
  };

  PageStyle.prototype.isAttached = function () {
    if (this.constructable) return !!this.sheet && document.adoptedStyleSheets.indexOf(this.sheet) !== -1;
    return !!this.el && this.el.isConnected;
  };

  PageStyle.prototype.remove = function () {
    this.css = '';
    var sheet = this.sheet;
    if (sheet && document.adoptedStyleSheets.indexOf(sheet) !== -1) {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(function (s) { return s !== sheet; });
    }
    if (this.el && this.el.parentNode) this.el.parentNode.removeChild(this.el);
  };

  // ---------------------------------------------------------------------------
  // CSS applied to the page for each feature. Everything is scoped under
  // `body`; the widget host lives outside <body> so it is never matched.
  // ---------------------------------------------------------------------------

  // Elements excluded from the "readable font" override so icon fonts keep
  // working: empty elements (icons drawn via ::before), aria-hidden decorations,
  // common icon class names, and code.
  var NOT_ICON = ':not(:empty):not([aria-hidden="true"]):not([class*="icon"]):not([class*="Icon"]):not([class^="fa"]):not([class*=" fa"])' +
    ':not([class*="material-symbols"]):not(.material-icons):not([class*="glyph"]):not(code):not(pre):not(kbd):not(samp)';

  function buildPageCss(s) {
    var css = [];
    var filters = [];

    if (s.contrast === 'dark') {
      css.push(
        'html, body { background-color: #000 !important; }',
        'body, body * { background-color: #000 !important; color: #fff !important; border-color: #fff !important; text-shadow: none !important; box-shadow: none !important; }',
        'body *::before, body *::after { color: #fff !important; border-color: #fff !important; text-shadow: none !important; }',
        'body a, body a * { color: #ffeb3b !important; }',
        'body button, body input, body select, body textarea { border: 1px solid #fff !important; }',
        'body ::placeholder { color: #d0d0d0 !important; opacity: 1 !important; }',
        'body img, body video, body picture, body canvas, body svg { background-color: transparent !important; }'
      );
    } else if (s.contrast === 'light') {
      css.push(
        'html, body { background-color: #fff !important; }',
        'body, body * { background-color: #fff !important; color: #000 !important; border-color: #000 !important; text-shadow: none !important; box-shadow: none !important; }',
        'body *::before, body *::after { color: #000 !important; border-color: #000 !important; text-shadow: none !important; }',
        'body a, body a * { color: #0000c8 !important; }',
        'body button, body input, body select, body textarea { border: 1px solid #000 !important; }',
        'body ::placeholder { color: #404040 !important; opacity: 1 !important; }',
        'body img, body video, body picture, body canvas, body svg { background-color: transparent !important; }'
      );
    } else if (s.contrast === 'invert') {
      filters.push('invert(1) hue-rotate(180deg)');
      // Re-invert media so photos and videos keep their natural colours.
      css.push('body img, body video, body canvas, body iframe, body embed, body object { filter: invert(1) hue-rotate(180deg) !important; }');
    }

    if (s.grayscale) filters.push('grayscale(1)');

    if (filters.length) {
      // Filtering the root element does not create a containing block for
      // position:fixed descendants, so sticky/fixed headers keep working.
      css.push('html { filter: ' + filters.join(' ') + ' !important; }');
    }

    if (s.links) {
      css.push(
        'body a[href], body [role="link"] { background-color: #ffeb3b !important; color: #000 !important; text-decoration: underline !important; text-decoration-thickness: 2px !important; text-underline-offset: 2px !important; outline: 2px solid #000 !important; outline-offset: 1px !important; }',
        'body a[href] *, body [role="link"] * { color: #000 !important; }'
      );
    }

    if (s.headings) {
      css.push('body h1, body h2, body h3, body h4, body h5, body h6, body [role="heading"] { outline: 3px dashed #d6006f !important; outline-offset: 3px !important; }');
    }

    if (s.readableFont) {
      css.push('body, body *' + NOT_ICON + ' { font-family: Arial, "Helvetica Neue", Helvetica, "Segoe UI", sans-serif !important; }');
    }

    if (s.textSpacing) {
      // WCAG 2.1 SC 1.4.12 values.
      css.push('body, body * { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important; }');
    }

    if (s.stopAnimations) {
      css.push(
        'html { scroll-behavior: auto !important; }',
        'body *, body *::before, body *::after { animation-duration: 0.001ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; transition-delay: 0s !important; scroll-behavior: auto !important; }'
      );
    }

    if (s.bigCursor) {
      css.push(
        'html, body, body * { cursor: ' + cursorUrl('#000') + ', auto !important; }',
        'body a[href], body a[href] *, body button, body button *, body [role="button"], body [role="button"] *, body label, body select, body summary, body input[type="checkbox"], body input[type="radio"], body input[type="submit"], body input[type="button"] { cursor: ' + cursorUrl('#ffd600') + ', pointer !important; }'
      );
    }

    if (s.focus) {
      css.push('body *:focus, body *:focus-visible { outline: 3px solid #ff6a00 !important; outline-offset: 2px !important; box-shadow: 0 0 0 6px rgba(255, 106, 0, 0.35) !important; }');
    }

    return css.join('\n');
  }

  // ---------------------------------------------------------------------------
  // Text scaler: scales the computed font-size (and px line-heights) of every
  // element by a factor, using !important inline styles. Works for px, em and
  // rem based sites alike. All original inline values are recorded and restored
  // exactly. New content is handled with a MutationObserver while active.
  // ---------------------------------------------------------------------------

  var SKIP_TAGS = {
    script: 1, style: 1, noscript: 1, template: 1, link: 1, meta: 1, head: 1, title: 1, br: 1, wbr: 1,
    iframe: 1, frame: 1, object: 1, embed: 1, param: 1, source: 1, track: 1, img: 1, picture: 1,
    video: 1, audio: 1, canvas: 1, map: 1, area: 1, hr: 1
  };

  function TextScaler(isOwnNode, withoutTransitions) {
    this.isOwnNode = isOwnNode;
    this.withoutTransitions = withoutTransitions;
    this.factor = 1;
    this.scaleLineHeight = true;
    this.records = new Map();
    this.observer = null;
    this.observedBody = null;
    this.pruneTimer = 0;
  }

  TextScaler.prototype.accept = function (el) {
    return el.nodeType === 1 && el.namespaceURI === HTML_NS && !SKIP_TAGS[el.localName] && !this.isOwnNode(el);
  };

  TextScaler.prototype.collect = function (rootEl, out) {
    if (!this.accept(rootEl)) return out;
    var self = this;
    out.push(rootEl);
    var walker = document.createTreeWalker(rootEl, 1 /* SHOW_ELEMENT */, {
      acceptNode: function (n) { return self.accept(n) ? 1 /* ACCEPT */ : 2 /* REJECT (skip subtree) */; }
    });
    var n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  };

  TextScaler.prototype.measure = function (el) {
    var cs = win.getComputedStyle(el);
    var lh = cs.lineHeight;
    return { fs: parseFloat(cs.fontSize), lh: /px$/.test(lh) ? parseFloat(lh) : null };
  };

  TextScaler.prototype.write = function (el, m) {
    if (!(m.fs > 0)) return;
    var st = el.style;
    var rec = this.records.get(el);
    if (!rec) {
      rec = {
        attr: el.getAttribute('style'),
        cssText: st.cssText,
        fs: st.getPropertyValue('font-size'),
        fsP: st.getPropertyPriority('font-size'),
        lh: st.getPropertyValue('line-height'),
        lhP: st.getPropertyPriority('line-height')
      };
      this.records.set(el, rec);
    }
    rec.sFs = round2(m.fs * this.factor) + 'px';
    rec.sLh = this.scaleLineHeight && m.lh != null ? round2(m.lh * this.factor) + 'px' : null;
    this.setScaled(el, rec);
  };

  TextScaler.prototype.setScaled = function (el, rec) {
    el.style.setProperty('font-size', rec.sFs, 'important');
    if (rec.sLh) el.style.setProperty('line-height', rec.sLh, 'important');
    else this.setOriginalLineHeight(el, rec);
  };

  TextScaler.prototype.setOriginalLineHeight = function (el, rec) {
    if (rec.lh) el.style.setProperty('line-height', rec.lh, rec.lhP);
    else el.style.removeProperty('line-height');
  };

  TextScaler.prototype.setOriginal = function (el, rec) {
    var st = el.style;
    if (rec.fs) st.setProperty('font-size', rec.fs, rec.fsP);
    else st.removeProperty('font-size');
    this.setOriginalLineHeight(el, rec);
  };

  TextScaler.prototype.restoreEl = function (el, rec) {
    this.setOriginal(el, rec);
    // Restore the exact original attribute text when nothing else changed,
    // so the DOM is byte-for-byte what it was (no leftover style="").
    if (el.style.cssText === rec.cssText) {
      // Reading the attribute first matters: Chromium serialises CSSOM changes
      // into the attribute lazily, and removing it before that sync leaves
      // style="" behind.
      var current = el.getAttribute('style');
      if (rec.attr === null) {
        if (current !== null) el.removeAttribute('style');
      } else if (current !== rec.attr) {
        el.setAttribute('style', rec.attr);
      }
    }
  };

  TextScaler.prototype.restoreAll = function () {
    var self = this;
    this.records.forEach(function (rec, el) { self.restoreEl(el, rec); });
    this.records.clear();
  };

  TextScaler.prototype.apply = function (factor, scaleLineHeight) {
    var self = this;
    this.factor = factor;
    this.scaleLineHeight = scaleLineHeight;
    if (factor === 1 && !this.records.size) {
      this.stopObserving();
      return;
    }
    this.withoutTransitions(function () {
      self.restoreAll();
      if (factor === 1 || !document.body) return;
      var els = self.collect(document.body, []);
      var ms = els.map(function (el) { return self.measure(el); }); // read everything first...
      for (var i = 0; i < els.length; i++) self.write(els[i], ms[i]); // ...then write.
    });
    if (factor === 1) this.stopObserving();
    else this.startObserving();
  };

  TextScaler.prototype.startObserving = function () {
    if (!document.body || typeof MutationObserver !== 'function') return;
    if (this.observer && this.observedBody === document.body) return;
    this.stopObserving();
    var self = this;
    this.observer = new MutationObserver(function (list) { self.onMutations(list); });
    this.observer.observe(document.body, { childList: true, subtree: true });
    this.observedBody = document.body;
  };

  TextScaler.prototype.stopObserving = function () {
    if (this.observer) this.observer.disconnect();
    this.observer = null;
    this.observedBody = null;
    if (this.pruneTimer) clearTimeout(this.pruneTimer);
    this.pruneTimer = 0;
  };

  TextScaler.prototype.onMutations = function (list) {
    var self = this;
    var roots = new Set();
    var removed = false;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.removedNodes.length) removed = true;
      for (var j = 0; j < m.addedNodes.length; j++) {
        var n = m.addedNodes[j];
        if (n.nodeType === 1 && n.isConnected) roots.add(n);
      }
    }
    if (removed && !this.pruneTimer) {
      this.pruneTimer = setTimeout(function () { self.pruneTimer = 0; self.prune(); }, 2000);
    }
    if (!roots.size) return;

    var tops = [];
    roots.forEach(function (n) {
      for (var p = n.parentElement; p; p = p.parentElement) if (roots.has(p)) return;
      tops.push(n);
    });

    var els = [];
    tops.forEach(function (r) { self.collect(r, els); });
    els = els.filter(function (el) { return !self.records.has(el); });
    if (!els.length) return;

    // To measure new nodes as they would be without scaling, temporarily put
    // their (scaled) ancestors back to their original values. Only ancestors
    // matter for inheritance, so this is exact and cheap.
    var chain = new Set();
    tops.forEach(function (r) {
      for (var p = r.parentElement; p; p = p.parentElement) if (self.records.has(p)) chain.add(p);
    });

    this.withoutTransitions(function () {
      chain.forEach(function (el) { self.setOriginal(el, self.records.get(el)); });
      var ms = els.map(function (el) { return self.measure(el); });
      chain.forEach(function (el) { self.setScaled(el, self.records.get(el)); });
      for (var k = 0; k < els.length; k++) self.write(els[k], ms[k]);
    });
  };

  TextScaler.prototype.prune = function () {
    var self = this;
    this.records.forEach(function (rec, el) {
      if (!el.isConnected) {
        self.restoreEl(el, rec);
        self.records.delete(el);
      }
    });
  };

  // ---------------------------------------------------------------------------
  // Shadow DOM stylesheet for the widget UI
  // ---------------------------------------------------------------------------

  var WIDGET_CSS = [
    ':host { all: initial; }',
    '.root {',
    '  --_primary: var(--mla-primary, #0b57d0);',
    '  --_on-primary: var(--mla-on-primary, #ffffff);',
    '  --_size: var(--mla-button-size, 44px);',
    '  --_ox: var(--mla-offset-x, 16px);',
    '  --_oy: var(--mla-offset-y, 16px);',
    '  --_gap: 10px;',
    '  --_panel-w: var(--mla-panel-width, 360px);',
    '  --_bg: var(--mla-panel-bg, #ffffff);',
    '  --_fg: var(--mla-panel-text, #1b1b1f);',
    '  --_muted: var(--mla-muted-text, #474c55);',
    '  --_border: var(--mla-border-color, #c4cad3);',
    '  --_tile-bg: var(--mla-tile-bg, #f2f4f7);',
    '  --_radius: var(--mla-radius, 14px);',
    '  font-family: var(--mla-font-family, system-ui, -apple-system, "Segoe UI", Arial, "Noto Sans Hebrew", sans-serif);',
    '  font-size: 15px; line-height: 1.4; font-weight: 400; color: var(--_fg);',
    '  -webkit-text-size-adjust: 100%; text-size-adjust: 100%;',
    '  letter-spacing: normal; word-spacing: normal; text-align: start; cursor: auto;',
    '}',
    '*, *::before, *::after { box-sizing: border-box; }',
    '[hidden] { display: none !important; }',
    'button, a { font: inherit; color: inherit; margin: 0; -webkit-tap-highlight-color: transparent; }',
    'button { cursor: pointer; }',
    'svg { display: block; flex: none; width: 100%; height: 100%; }',
    ':focus { outline: none; }',
    ':focus-visible { outline: 3px solid #111 !important; outline-offset: 2px; box-shadow: 0 0 0 2px #ffdd00, 0 0 0 5px #111; }',
    '.sr-only { position: absolute !important; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0; }',

    /* Trigger button */
    '.trigger { position: fixed; z-index: 3; width: var(--_size); height: var(--_size); padding: 0; display: grid; place-items: center;',
    '  border: var(--mla-button-border, 2px solid #ffffff); border-radius: var(--mla-button-radius, 50%);',
    '  background: var(--mla-button-bg, var(--_primary)); color: var(--mla-button-color, var(--_on-primary));',
    '  box-shadow: var(--mla-button-shadow, 0 2px 10px rgba(0, 0, 0, 0.35)); transition: scale 0.15s ease; }',
    '.trigger:hover { scale: 1.07; }',
    '.trigger-icon { display: block; width: 64%; height: 64%; pointer-events: none; }',
    '.badge { position: absolute; top: -3px; right: -3px; width: 15px; height: 15px; border-radius: 50%; background: #137333; border: 2px solid #fff; pointer-events: none; }',
    '.pos-bottom-left .trigger { bottom: var(--_oy); left: var(--_ox); }',
    '.pos-bottom-right .trigger { bottom: var(--_oy); right: var(--_ox); }',
    '.pos-top-left .trigger { top: var(--_oy); left: var(--_ox); }',
    '.pos-top-right .trigger { top: var(--_oy); right: var(--_ox); }',
    '.pos-middle-left .trigger { top: 50%; translate: 0 -50%; left: var(--_ox); }',
    '.pos-middle-right .trigger { top: 50%; translate: 0 -50%; right: var(--_ox); }',

    /* Panel */
    '.panel { position: fixed; z-index: 2; display: flex; flex-direction: column; overflow: hidden;',
    '  width: min(var(--_panel-w), calc(100vw - 16px));',
    '  max-height: calc(100vh - var(--_size) - var(--_oy) - var(--_gap) - 12px);',
    '  max-height: calc(100dvh - var(--_size) - var(--_oy) - var(--_gap) - 12px);',
    '  background: var(--_bg); color: var(--_fg); border: 1px solid var(--_border); border-radius: var(--_radius);',
    '  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3); }',
    '.pos-bottom-left .panel { bottom: calc(var(--_oy) + var(--_size) + var(--_gap)); left: max(8px, var(--_ox)); }',
    '.pos-bottom-right .panel { bottom: calc(var(--_oy) + var(--_size) + var(--_gap)); right: max(8px, var(--_ox)); }',
    '.pos-top-left .panel { top: calc(var(--_oy) + var(--_size) + var(--_gap)); left: max(8px, var(--_ox)); }',
    '.pos-top-right .panel { top: calc(var(--_oy) + var(--_size) + var(--_gap)); right: max(8px, var(--_ox)); }',
    '.pos-middle-left .panel, .pos-middle-right .panel { top: 50%; translate: 0 -50%; max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); }',
    '.pos-middle-left .panel { left: calc(var(--_ox) + var(--_size) + var(--_gap)); }',
    '.pos-middle-right .panel { right: calc(var(--_ox) + var(--_size) + var(--_gap)); }',
    '@media (max-width: 480px) {',
    '  .panel { left: 8px !important; right: 8px !important; width: auto; }',
    '  .pos-middle-left .panel, .pos-middle-right .panel { top: 8px; translate: none; max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); }',
    '}',
    '.header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px 10px 16px; background: var(--_primary); color: var(--_on-primary); flex: none; }',
    '.root[dir="rtl"] .header { padding: 10px 16px 10px 12px; }',
    '.title { margin: 0; font-size: 17px; font-weight: 700; line-height: 1.3; color: inherit; }',
    '.icon-btn { width: 40px; height: 40px; padding: 8px; border: 0; border-radius: 8px; background: transparent; color: inherit; display: grid; place-items: center; }',
    '.icon-btn:hover { background: rgba(255, 255, 255, 0.18); }',
    '.content { overflow: auto; overscroll-behavior: contain; flex: 1 1 auto; min-height: 0; }',
    '.font-row { display: flex; align-items: center; gap: 8px; margin: 14px 16px 4px; padding: 8px 10px; border: 1px solid var(--_border); border-radius: 10px; background: var(--_tile-bg); }',
    '.font-label { flex: 1 1 auto; font-weight: 600; }',
    '.font-btn { width: 40px; height: 40px; padding: 9px; border: 2px solid var(--_primary); border-radius: 8px; background: var(--_bg); color: var(--_primary); display: grid; place-items: center; }',
    '.font-btn:hover { background: var(--_primary); color: var(--_on-primary); }',
    '.font-btn[aria-disabled="true"] { opacity: 0.45; cursor: not-allowed; background: var(--_bg) !important; color: var(--_primary) !important; }',
    '.font-value { min-width: 52px; text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; }',
    '.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding: 12px 16px 14px; margin: 0; list-style: none; }',
    '.tile { position: relative; width: 100%; min-height: 72px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; padding: 8px 6px;',
    '  border: 2px solid var(--_border); border-radius: 10px; background: var(--_tile-bg); color: var(--_fg); text-align: center; line-height: 1.25; }',
    '.tile:hover { border-color: var(--_primary); }',
    '.tile-icon { width: 26px; height: 26px; }',
    '.tile[aria-pressed="true"] { background: var(--_primary); border-color: var(--_primary); color: var(--_on-primary); }',
    '.tile-check { position: absolute; top: 6px; right: 6px; width: 18px; height: 18px; padding: 2px; border-radius: 50%; background: var(--_on-primary); color: var(--_primary); display: none; }',
    '.root[dir="rtl"] .tile-check { right: auto; left: 6px; }',
    '.tile[aria-pressed="true"] .tile-check { display: block; }',
    '.footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--_border); flex: none; flex-wrap: wrap; }',
    '.footer-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 8px 12px; border: 2px solid var(--_primary); border-radius: 8px; background: var(--_bg); color: var(--_primary); font-weight: 600; text-decoration: none; }',
    '.footer-btn:hover { background: var(--_primary); color: var(--_on-primary); }',
    '.footer-btn .ico { width: 20px; height: 20px; }',
    '.statement-view { padding: 14px 16px 16px; color: var(--_fg); }',
    '.statement-view h3 { margin: 0 0 10px; font-size: 17px; }',
    '.statement-view p { margin: 0 0 10px; }',
    '.statement-view ul { margin: 0 0 10px; padding-inline-start: 20px; }',
    '.statement-view dl { margin: 0 0 10px; display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; }',
    '.statement-view dt { font-weight: 700; }',
    '.statement-view dd { margin: 0; }',
    '.statement-view a { color: var(--_primary); }',
    '.statement-view .muted { color: var(--_muted); font-size: 14px; }',
    '.back-btn .ico { width: 18px; height: 18px; }',
    '.root[dir="ltr"] .back-btn .ico { transform: scaleX(-1); }',

    /* Reading guide & image tooltip */
    '.guide { position: fixed; z-index: 1; left: 0; right: 0; top: 0; height: 16px; pointer-events: none;',
    '  background: rgba(255, 221, 0, 0.28); border-top: 3px solid #111; border-bottom: 3px solid #111; box-shadow: 0 0 0 1px #fff; }',
    '.tooltip { position: fixed; z-index: 4; top: 0; left: 0; max-width: min(340px, calc(100vw - 16px)); padding: 8px 10px; border-radius: 6px;',
    '  background: #111; color: #fff; font-size: 15px; line-height: 1.4; pointer-events: none; box-shadow: 0 4px 14px rgba(0,0,0,.3); }',

    /* When the page is colour-inverted, invert the widget back. */
    ':host([data-invert]) .trigger, :host([data-invert]) .panel, :host([data-invert]) .tooltip, :host([data-invert]) .guide { filter: invert(1) hue-rotate(180deg); }',
    '@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; } }',
    '@media print { .root { display: none !important; } }',
    '@media (forced-colors: active) { .trigger, .tile, .font-btn, .footer-btn, .panel { border: 2px solid CanvasText; } .tile[aria-pressed="true"] { outline: 3px solid Highlight; } }'
  ].join('\n');

  // ---------------------------------------------------------------------------
  // Widget instance
  // ---------------------------------------------------------------------------

  function parseHotkey(str) {
    if (!str || typeof str !== 'string') return null;
    var parts = str.toLowerCase().split('+').map(function (p) { return p.trim(); }).filter(Boolean);
    var key = parts.pop();
    if (!key) return null;
    var hk = { alt: false, shift: false, ctrl: false, meta: false, key: key, code: null };
    parts.forEach(function (p) {
      if (p === 'alt' || p === 'option') hk.alt = true;
      else if (p === 'shift') hk.shift = true;
      else if (p === 'ctrl' || p === 'control') hk.ctrl = true;
      else if (p === 'meta' || p === 'cmd' || p === 'command') hk.meta = true;
    });
    if (/^[a-z]$/.test(key)) hk.code = 'Key' + key.toUpperCase();
    else if (/^[0-9]$/.test(key)) hk.code = 'Digit' + key;
    return hk;
  }

  function Widget(options) {
    this.opts = options;
    this.applyLang(options.lang, options.texts);
    this.listeners = { change: [], open: [], close: [] };
    this.storage = options.persist ? safeStorage() : null;
    this.state = sanitizeState(this.loadState());
    this.isOpen = false;
    this.view = 'main';
    this.host = null;
    this.shadow = null;
    this.els = {};
    this.cleanups = [];
    this.pageStyle = new PageStyle(options.nonce);
    this.blocker = new PageStyle(options.nonce);
    var self = this;
    this.scaler = new TextScaler(
      function (el) { return el === self.host; },
      function (fn) { self.withoutTransitions(fn); }
    );
    this.pausedVideos = [];
    this.lastWidth = win.innerWidth;
    this.destroyed = false;
    this.domReady = false;
    this.htmlObserver = null;

    // Page-level CSS can be applied immediately (even from <head>), which
    // avoids a flash of un-adjusted content when settings were persisted.
    this.applyPageCss();

    if (document.readyState === 'loading') {
      this.onReady = function () { self.ready(); };
      document.addEventListener('DOMContentLoaded', this.onReady);
    } else {
      this.ready();
    }
  }

  Widget.prototype.applyLang = function (lang, texts) {
    var code = resolveLang(lang);
    this.t = assign({}, I18N[code], texts || {});
    // Own texts for a language without built-in ones (lang: 'ru' plus Russian texts) are in that language.
    var asked = String(lang || '').toLowerCase().split('-')[0];
    this.langCode = texts && asked && asked !== code ? String(lang) : code;
  };

  /** Switch the widget's texts and direction to another language, keeping its settings (and the open panel). */
  Widget.prototype.setLang = function (lang, texts) {
    if (texts === undefined) texts = this.opts.texts;
    var prevT = this.t;
    this.opts.lang = lang;
    this.opts.texts = texts;
    this.applyLang(lang, texts);
    if (!this.domReady || this.destroyed) return;
    var same = true;
    for (var k in this.t) if (this.t[k] !== prevT[k]) same = false;
    if (same && this.els.root && this.els.root.getAttribute('lang') === this.langCode) return;
    var hadFocus = !!(this.shadow && this.shadow.activeElement);
    this.build();
    this.render();
    if (this.isOpen) {
      // Same panel, new words: no close/open events, and the page listeners of the open panel stay as they are.
      this.els.panel.hidden = false;
      if (this.els.trigger) this.els.trigger.setAttribute('aria-expanded', 'true');
      this.showView(this.view, true);
      var h = this.view === 'statement' ? this.els.statementView.querySelector('h3') : this.els.title;
      if (hadFocus && h) { try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
    } else if (hadFocus && this.els.trigger) {
      this.els.trigger.focus();
    }
  };

  Widget.prototype.ready = function () {
    if (this.destroyed || this.domReady) return;
    this.domReady = true;
    if (this.onReady) document.removeEventListener('DOMContentLoaded', this.onReady);
    this.mount();
    this.bindExternalTrigger();
    this.bindHotkey();
    this.applyDomFeatures();
    this.render();
  };

  // ---- persistence ----------------------------------------------------------

  Widget.prototype.loadState = function () {
    if (!this.storage) return null;
    try {
      var raw = this.storage.getItem(this.opts.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  };

  Widget.prototype.saveState = function () {
    if (!this.storage) return;
    try {
      if (isDefaultState(this.state)) this.storage.removeItem(this.opts.storageKey);
      else this.storage.setItem(this.opts.storageKey, JSON.stringify(this.state));
    } catch (e) { /* quota / privacy mode: ignore */ }
  };

  // ---- mounting -------------------------------------------------------------

  Widget.prototype.mount = function () {
    var o = this.opts;
    var host = document.createElement(TAG);
    // Lock the host: page CSS can't style it (inline !important wins), and it
    // takes no space. Custom properties are not reset by `all`, so
    // `mashlom-a11y { --mla-primary: red }` in page CSS still works.
    host.style.cssText = 'all: initial !important; display: block !important; position: fixed !important; top: 0 !important; left: 0 !important; ' +
      'width: 0 !important; height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; ' +
      'z-index: ' + (parseInt(o.zIndex, 10) || DEFAULT_OPTIONS.zIndex) + ' !important;';

    var shadow = host.attachShadow({ mode: 'open' });
    this.host = host;
    this.shadow = shadow;

    var styleText = WIDGET_CSS + '\n' + (o.css || '');
    var sheetOk = false;
    try {
      if ('adoptedStyleSheets' in shadow) {
        var sheet = new CSSStyleSheet();
        sheet.replaceSync(styleText);
        shadow.adoptedStyleSheets = [sheet];
        sheetOk = true;
      }
    } catch (e) { sheetOk = false; }
    this.styleTag = sheetOk ? '' : '<style' + (o.nonce ? ' nonce="' + escapeHtml(o.nonce) + '"' : '') + '>' + styleText + '</style>';

    this.build();

    var self = this;
    shadow.addEventListener('click', function (e) { self.onClick(e); });
    shadow.addEventListener('keydown', function (e) { self.onKeydown(e); });

    this.attachHost();

    // Keep the widget alive if a framework re-renders <html> children
    // (e.g. hydration that removes unknown nodes) and follow <body> swaps
    // (Turbo/pjax) for features that observe the body.
    if (typeof MutationObserver === 'function') {
      this.lastBody = document.body;
      this.htmlObserver = new MutationObserver(function () {
        if (self.destroyed) return;
        if (!self.host.isConnected) self.attachHost();
        if (document.body !== self.lastBody) {
          self.lastBody = document.body;
          self.applyDomFeatures();
        }
      });
      this.htmlObserver.observe(document.documentElement, { childList: true });
    }
  };

  /** The widget's markup (in the current language) inside the shadow root. Called again by setLang(). */
  Widget.prototype.build = function () {
    var o = this.opts;
    var t = this.t;
    var shadow = this.shadow;
    var vars = [];
    if (o.primaryColor) vars.push('--mla-primary:' + o.primaryColor);
    if (cssLength(o.buttonSize)) vars.push('--mla-button-size:' + cssLength(o.buttonSize));
    if (cssLength(o.offsetX)) vars.push('--mla-offset-x:' + cssLength(o.offsetX));
    if (cssLength(o.offsetY)) vars.push('--mla-offset-y:' + cssLength(o.offsetY));

    var position = POSITIONS.indexOf(o.position) !== -1 ? o.position : DEFAULT_OPTIONS.position;
    var features = Array.isArray(o.features) && o.features.length ? o.features : ALL_FEATURES;
    var has = function (f) { return features.indexOf(f) !== -1; };
    this.features = features;

    var tilesHtml = TILES.filter(function (tile) { return has(tile.id); }).map(function (tile) {
      return '<li><button type="button" class="tile" part="tile tile-' + tile.id + '" data-tile="' + tile.id + '" aria-pressed="false">' +
        '<span class="tile-icon">' + ICONS[tile.icon] + '</span>' +
        '<span class="tile-label">' + escapeHtml(t[tile.id]) + '</span>' +
        '<span class="tile-check">' + ICONS.check + '</span>' +
        '</button></li>';
    }).join('');

    var st = this.statementConfig();
    var statementHtml = '';
    if (st && st.url) {
      // A document in another tab: say so (G201), and say when it is a PDF (it opens in a viewer, not as a page).
      var newTab = o.statementTarget && o.statementTarget !== '_self';
      statementHtml = '<a class="footer-btn statement-link" part="statement-link" href="' + escapeHtml(st.url) + '"' +
        (o.statementTarget ? ' target="' + escapeHtml(o.statementTarget) + '" rel="noopener noreferrer"' : '') + '>' +
        '<span class="ico">' + ICONS.statement + '</span>' + escapeHtml(t.statement) +
        (isPdfUrl(st.url) ? ' (' + escapeHtml(t.pdf) + ')' : '') +
        (newTab ? '<span class="sr-only">, ' + escapeHtml(t.newTab) + '</span>' : '') + '</a>';
    } else if (st) {
      statementHtml = '<button type="button" class="footer-btn statement-link" part="statement-link" data-action="statement">' +
        '<span class="ico">' + ICONS.statement + '</span>' + escapeHtml(t.statement) + '</button>';
    }

    var langAttr = escapeHtml(this.langCode);
    shadow.innerHTML = this.styleTag +
      '<div class="root pos-' + position + '" part="root" dir="' + (t.dir === 'ltr' ? 'ltr' : 'rtl') + '" lang="' + langAttr + '"' +
      (vars.length ? ' style="' + escapeHtml(vars.join(';')) + '"' : '') + '>' +
        (o.showButton !== false ?
          '<button type="button" class="trigger" part="trigger" aria-label="' + escapeHtml(t.trigger) + '" aria-expanded="false" aria-controls="mla-panel" aria-haspopup="dialog">' +
            '<span class="trigger-icon" part="trigger-icon">' + (o.icon || ICONS.access) + '</span>' +
            '<span class="badge" part="badge" hidden></span>' +
          '</button>' : '') +
        '<div class="panel" id="mla-panel" part="panel" role="dialog" aria-modal="true" aria-labelledby="mla-title" hidden>' +
          '<div class="header" part="header">' +
            '<h2 class="title" id="mla-title" tabindex="-1">' + escapeHtml(t.title) + '</h2>' +
            '<button type="button" class="icon-btn close-btn" part="close" data-action="close" aria-label="' + escapeHtml(t.close) + '">' + ICONS.close + '</button>' +
          '</div>' +
          '<div class="content" part="content">' +
            '<div class="main-view">' +
              (has('fontSize') ?
                '<div class="font-row" part="font-size" role="group" aria-labelledby="mla-font-label">' +
                  '<span class="font-label" id="mla-font-label">' + escapeHtml(t.fontSize) + '</span>' +
                  '<button type="button" class="font-btn" part="font-button" data-action="font-dec" aria-label="' + escapeHtml(t.fontDecrease) + '">' + ICONS.minus + '</button>' +
                  '<span class="font-value" aria-hidden="true">100%</span>' +
                  '<button type="button" class="font-btn" part="font-button" data-action="font-inc" aria-label="' + escapeHtml(t.fontIncrease) + '">' + ICONS.plus + '</button>' +
                '</div>' : '') +
              (tilesHtml ? '<ul class="grid" role="list">' + tilesHtml + '</ul>' : '') +
            '</div>' +
            '<div class="statement-view" part="statement" hidden></div>' +
          '</div>' +
          '<div class="footer" part="footer">' +
            '<button type="button" class="footer-btn reset-btn" part="reset" data-action="reset"><span class="ico">' + ICONS.reset + '</span>' + escapeHtml(t.reset) + '</button>' +
            statementHtml +
          '</div>' +
        '</div>' +
        '<div class="sr-only live" role="status" aria-live="polite"></div>' +
        '<div class="guide" part="reading-guide" hidden></div>' +
        '<div class="tooltip" part="tooltip" hidden></div>' +
      '</div>';

    var q = function (sel) { return shadow.querySelector(sel); };
    this.els = {
      root: q('.root'),
      trigger: q('.trigger'),
      badge: q('.badge'),
      panel: q('.panel'),
      title: q('.title'),
      mainView: q('.main-view'),
      statementView: q('.statement-view'),
      fontValue: q('.font-value'),
      fontDec: q('[data-action="font-dec"]'),
      fontInc: q('[data-action="font-inc"]'),
      live: q('.live'),
      guide: q('.guide'),
      tooltip: q('.tooltip')
    };
    // a rebuild (setLang) starts with the tooltip hidden; the reading guide shows again on the next pointer move
    this.altTarget = null;
  };

  Widget.prototype.attachHost = function () {
    // Mounted as the last child of <html>, i.e. outside <body>, so it does not
    // alter body's children (no :last-child / nth-child side effects) and page
    // rules scoped to `body ...` can never reach it.
    document.documentElement.appendChild(this.host);
  };

  Widget.prototype.statementConfig = function () {
    var o = this.opts;
    if (o.statementUrl) return { url: o.statementUrl };
    if (typeof o.statement === 'string') return { url: o.statement };
    if (isPlainObject(o.statement)) return o.statement;
    return null;
  };

  Widget.prototype.bindExternalTrigger = function () {
    var self = this;
    var tr = this.opts.trigger;
    if (!tr) return;
    var nodes = typeof tr === 'string' ? Array.prototype.slice.call(document.querySelectorAll(tr)) : [tr];
    nodes.forEach(function (node) {
      if (!node || !node.addEventListener) return;
      var onClick = function (e) { e.preventDefault(); self.toggle(); };
      node.addEventListener('click', onClick);
      self.externalTriggers = (self.externalTriggers || []).concat([node]);
      self.cleanups.push(function () { node.removeEventListener('click', onClick); });
    });
  };

  Widget.prototype.bindHotkey = function () {
    var hk = parseHotkey(this.opts.hotkey);
    if (!hk) return;
    var self = this;
    var onKey = function (e) {
      if (e.altKey !== hk.alt || e.shiftKey !== hk.shift || e.ctrlKey !== hk.ctrl || e.metaKey !== hk.meta) return;
      var match = hk.code ? e.code === hk.code : String(e.key).toLowerCase() === hk.key;
      if (!match) return;
      e.preventDefault();
      self.toggle();
    };
    document.addEventListener('keydown', onKey);
    this.cleanups.push(function () { document.removeEventListener('keydown', onKey); });
  };

  // ---- events from the UI ----------------------------------------------------

  Widget.prototype.onClick = function (e) {
    var target = e.target && e.target.closest ? e.target.closest('button, a') : null;
    if (!target) return;
    if (target === this.els.trigger) { this.toggle(); return; }
    var tileId = target.getAttribute('data-tile');
    if (tileId) { this.toggleTile(tileId); return; }
    var action = target.getAttribute('data-action');
    if (action === 'close') this.close(true);
    else if (action === 'font-inc') this.changeFont(1);
    else if (action === 'font-dec') this.changeFont(-1);
    else if (action === 'reset') this.reset(true);
    else if (action === 'statement') this.showView('statement');
    else if (action === 'back') this.showView('main');
  };

  Widget.prototype.onKeydown = function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      if (this.isOpen) {
        e.stopPropagation();
        this.close(true);
      }
    } else if (e.key === 'Tab' && this.isOpen && !e.altKey && !e.ctrlKey && !e.metaKey) {
      this.containTab(e);
    }
  };

  /**
   * The open panel is a modal dialog: Tab and Shift+Tab cycle through its controls instead of leaving it
   * for the page behind. Escape and the close button still leave it (and return focus to the trigger).
   */
  Widget.prototype.containTab = function (e) {
    var items = Array.prototype.filter.call(
      this.els.panel.querySelectorAll('button, a[href], input, select, textarea, [tabindex]'),
      function (el) { return !el.disabled && el.getAttribute('tabindex') !== '-1' && el.getClientRects().length > 0; }
    );
    if (!items.length) return;
    var active = this.shadow.activeElement;
    var inside = !!active && this.els.panel.contains(active);
    // Only wrap at the ends. Other stops the browser adds in between (Firefox makes a scrolling area one)
    // are left to the browser, so this checks for controls before / after in document order.
    var FOLLOWING = 4;
    var PRECEDING = 2;
    var any = function (bit) { return items.some(function (el) { return el !== active && (active.compareDocumentPosition(el) & bit); }); };
    var next = null;
    if (e.shiftKey && (!inside || !any(PRECEDING))) next = items[items.length - 1];
    else if (!e.shiftKey && (!inside || !any(FOLLOWING))) next = items[0];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  Widget.prototype.toggleTile = function (tileId) {
    var tile = null;
    for (var i = 0; i < TILES.length; i++) if (TILES[i].id === tileId) tile = TILES[i];
    if (!tile) return;
    var label = this.t[tile.id];
    var on;
    if (tile.key === 'contrast') {
      on = this.state.contrast !== tile.value;
      this.setState({ contrast: on ? tile.value : 'none' });
    } else {
      on = !this.state[tile.key];
      var patch = {};
      patch[tile.key] = on;
      this.setState(patch);
    }
    this.announce(fmt(on ? this.t.enabled : this.t.disabled, label));
  };

  Widget.prototype.changeFont = function (dir) {
    var next = Math.max(FONT_MIN, Math.min(FONT_MAX, this.state.fontStep + dir));
    if (next === this.state.fontStep) return;
    this.setState({ fontStep: next });
    this.announce(fmt(this.t.fontLevel, Math.round((1 + next * FONT_STEP) * 100)));
  };

  Widget.prototype.announce = function (msg) {
    var live = this.els.live;
    if (!live) return;
    live.textContent = '';
    // A tiny delay makes repeated identical messages be read again.
    setTimeout(function () { live.textContent = msg; }, 50);
  };

  // ---- open / close ---------------------------------------------------------

  Widget.prototype.open = function () {
    if (this.isOpen || !this.domReady) return;
    var self = this;
    this.isOpen = true;
    this.returnFocus = document.activeElement;
    this.els.panel.hidden = false;
    if (this.els.trigger) this.els.trigger.setAttribute('aria-expanded', 'true');
    (this.externalTriggers || []).forEach(function (n) { n.setAttribute && n.setAttribute('aria-expanded', 'true'); });
    this.showView('main', true);
    try { this.els.title.focus({ preventScroll: true }); } catch (e) { this.els.title.focus(); }

    // Close on outside interaction / focus leaving the widget. These page
    // listeners only exist while the panel is open.
    this.onDocPointer = function (e) {
      var path = e.composedPath ? e.composedPath() : [];
      if (path.indexOf(self.host) !== -1) return;
      if ((self.externalTriggers || []).some(function (n) { return path.indexOf(n) !== -1; })) return;
      self.close(false);
    };
    this.onDocFocus = function (e) {
      if (e.target === self.host) return;
      if ((self.externalTriggers || []).indexOf(e.target) !== -1) return;
      self.close(false);
    };
    document.addEventListener('pointerdown', this.onDocPointer, true);
    document.addEventListener('focusin', this.onDocFocus, true);
    this.emit('open');
  };

  Widget.prototype.close = function (restoreFocus) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.els.panel.hidden = true;
    if (this.els.trigger) this.els.trigger.setAttribute('aria-expanded', 'false');
    (this.externalTriggers || []).forEach(function (n) { n.setAttribute && n.setAttribute('aria-expanded', 'false'); });
    document.removeEventListener('pointerdown', this.onDocPointer, true);
    document.removeEventListener('focusin', this.onDocFocus, true);
    if (restoreFocus) {
      var target = this.els.trigger || this.returnFocus;
      if (target && target.focus) { try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); } }
    }
    this.emit('close');
  };

  Widget.prototype.toggle = function () {
    if (this.isOpen) this.close(true);
    else this.open();
  };

  Widget.prototype.showView = function (view, silent) {
    this.view = view;
    var isStatement = view === 'statement';
    this.els.mainView.hidden = isStatement;
    this.els.statementView.hidden = !isStatement;
    if (isStatement) {
      this.renderStatement();
      if (!silent) {
        var h = this.els.statementView.querySelector('h3');
        if (h) h.focus();
      }
    } else if (!silent) {
      var btn = this.shadow.querySelector('[data-action="statement"]');
      if (btn) btn.focus();
    }
  };

  Widget.prototype.renderStatement = function () {
    var t = this.t;
    var st = this.statementConfig() || {};
    var view = this.els.statementView;
    var featureNames = this.features.filter(function (f) { return t[f]; }).map(function (f) { return t[f]; });
    var c = st.coordinator || {};
    var rows = '';
    if (c.name) rows += '<dt>' + escapeHtml(t.statementName) + '</dt><dd>' + escapeHtml(c.name) + '</dd>';
    if (c.phone) rows += '<dt>' + escapeHtml(t.statementPhone) + '</dt><dd><a href="tel:' + escapeHtml(String(c.phone).replace(/[^\d+]/g, '')) + '">' + escapeHtml(c.phone) + '</a></dd>';
    if (c.email) rows += '<dt>' + escapeHtml(t.statementEmail) + '</dt><dd><a href="mailto:' + escapeHtml(c.email) + '">' + escapeHtml(c.email) + '</a></dd>';
    view.innerHTML =
      '<h3 tabindex="-1">' + escapeHtml(t.statementTitle) + (st.organization ? ' – ' + escapeHtml(st.organization) : '') + '</h3>' +
      '<p>' + escapeHtml(st.intro || t.statementIntro) + '</p>' +
      (st.extraHtml ? '<div class="extra">' + st.extraHtml + '</div>' : '') +
      (featureNames.length ? '<p>' + escapeHtml(t.statementWidget) + '</p><ul>' + featureNames.map(function (n) { return '<li>' + escapeHtml(n) + '</li>'; }).join('') + '</ul>' : '') +
      (rows ? '<p>' + escapeHtml(t.statementContact) + '</p><dl>' + rows + '</dl>' : '') +
      (st.updated ? '<p class="muted">' + escapeHtml(fmt(t.statementUpdated, st.updated)) + '</p>' : '') +
      '<button type="button" class="footer-btn back-btn" data-action="back"><span class="ico">' + ICONS.back + '</span>' + escapeHtml(t.back) + '</button>';
  };

  // ---- state ----------------------------------------------------------------

  Widget.prototype.setState = function (patch) {
    var prev = this.state;
    var next = sanitizeState(assign({}, prev, patch));
    var changed = false;
    for (var k in next) if (next[k] !== prev[k]) changed = true;
    if (!changed) return;
    this.state = next;
    this.saveState();
    this.applyPageCss();
    var domAffecting = next.fontStep !== prev.fontStep || next.textSpacing !== prev.textSpacing ||
      next.stopAnimations !== prev.stopAnimations || next.readingGuide !== prev.readingGuide ||
      next.altText !== prev.altText || next.contrast !== prev.contrast;
    if (domAffecting) this.applyDomFeatures(prev);
    this.render();
    var snapshot = assign({}, next);
    this.emit('change', snapshot);
    if (typeof this.opts.onChange === 'function') {
      try { this.opts.onChange(snapshot); } catch (e) { setTimeout(function () { throw e; }); }
    }
  };

  Widget.prototype.reset = function (announce) {
    this.setState(assign({}, DEFAULT_STATE));
    if (announce) this.announce(this.t.resetDone);
  };

  Widget.prototype.applyPageCss = function () {
    this.pageStyle.set(buildPageCss(this.state));
  };

  Widget.prototype.withoutTransitions = function (fn) {
    this.blocker.set('*, *::before, *::after { transition: none !important; }');
    try {
      fn();
      if (document.body) void document.body.offsetWidth; // flush styles while transitions are off
    } finally {
      this.blocker.remove();
    }
  };

  Widget.prototype.applyDomFeatures = function (prev) {
    if (!this.domReady) return;
    var s = this.state;
    var self = this;

    // Text size
    var factor = round2(1 + s.fontStep * FONT_STEP);
    if (!prev || prev.fontStep !== s.fontStep || prev.textSpacing !== s.textSpacing || this.scaler.observedBody !== document.body) {
      this.scaler.apply(factor, !s.textSpacing);
    }
    if (factor !== 1) {
      if (!this.onLoad && document.readyState !== 'complete') {
        // Late stylesheets/fonts can change sizes: re-measure once loaded.
        this.onLoad = function () { self.onLoad = null; if (self.scaler.factor !== 1) self.scaler.apply(self.scaler.factor, self.scaler.scaleLineHeight); };
        win.addEventListener('load', this.onLoad);
      }
      if (!this.onResize) {
        this.onResize = function () {
          if (win.innerWidth === self.lastWidth) return; // ignore mobile toolbar height changes
          self.lastWidth = win.innerWidth;
          clearTimeout(self.resizeTimer);
          self.resizeTimer = setTimeout(function () {
            if (self.scaler.factor !== 1) self.scaler.apply(self.scaler.factor, self.scaler.scaleLineHeight);
          }, 250);
        };
        win.addEventListener('resize', this.onResize);
      }
    } else {
      this.unbindScaleListeners();
    }

    // Stop animations: also pause autoplaying videos (and resume them later).
    if (s.stopAnimations && !this.videosPaused) {
      this.videosPaused = true;
      this.pausedVideos = Array.prototype.filter.call(document.querySelectorAll('video'), function (v) {
        if (!v.paused && (v.autoplay || v.loop || v.muted)) { try { v.pause(); return true; } catch (e) { return false; } }
        return false;
      });
    } else if (!s.stopAnimations && this.videosPaused) {
      this.videosPaused = false;
      this.pausedVideos.forEach(function (v) {
        if (v.isConnected && v.paused) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ } }
      });
      this.pausedVideos = [];
    }

    // Reading guide (rendered inside the shadow root)
    if (s.readingGuide && !this.onGuideMove) {
      this.onGuideMove = function (e) {
        var g = self.els.guide;
        if (!g) return;
        g.hidden = false;
        g.style.transform = 'translateY(' + Math.round(e.clientY - 8) + 'px)';
      };
      document.addEventListener('pointermove', this.onGuideMove, { passive: true });
    } else if (!s.readingGuide && this.onGuideMove) {
      document.removeEventListener('pointermove', this.onGuideMove, { passive: true });
      this.onGuideMove = null;
      if (this.els.guide) this.els.guide.hidden = true;
    }

    // Image descriptions tooltip (rendered inside the shadow root)
    if (s.altText && !this.onAltOver) {
      this.onAltOver = function (e) { self.showAltTooltip(e); };
      this.onAltOut = function (e) {
        if (self.altTarget && e.target === self.altTarget) self.hideAltTooltip();
      };
      document.addEventListener('mouseover', this.onAltOver, true);
      document.addEventListener('mouseout', this.onAltOut, true);
      document.addEventListener('scroll', this.onAltOut, true);
    } else if (!s.altText && this.onAltOver) {
      document.removeEventListener('mouseover', this.onAltOver, true);
      document.removeEventListener('mouseout', this.onAltOut, true);
      document.removeEventListener('scroll', this.onAltOut, true);
      this.onAltOver = this.onAltOut = null;
      this.hideAltTooltip();
    }

    if (this.host) {
      if (s.contrast === 'invert') this.host.setAttribute('data-invert', '');
      else this.host.removeAttribute('data-invert');
    }
  };

  Widget.prototype.unbindScaleListeners = function () {
    if (this.onLoad) { win.removeEventListener('load', this.onLoad); this.onLoad = null; }
    if (this.onResize) { win.removeEventListener('resize', this.onResize); this.onResize = null; }
    clearTimeout(this.resizeTimer);
  };

  Widget.prototype.showAltTooltip = function (e) {
    var el = e.target;
    if (!el || el.nodeType !== 1 || el === this.host) return;
    var text = null;
    var name = el.localName;
    if (name === 'img' || (name === 'input' && el.type === 'image')) {
      if (!el.hasAttribute('alt')) text = el.getAttribute('aria-label') || el.getAttribute('title') || this.t.imageNoAlt;
      else text = el.getAttribute('alt').trim() || el.getAttribute('aria-label') || this.t.imageDecorative;
    } else if (el.getAttribute('role') === 'img' || name === 'svg') {
      text = el.getAttribute('aria-label');
      if (!text && name === 'svg') {
        var titleEl = el.querySelector('title');
        text = titleEl ? titleEl.textContent : null;
      }
    }
    if (!text) return;
    var tip = this.els.tooltip;
    this.altTarget = el;
    tip.textContent = text;
    tip.hidden = false;
    var r = el.getBoundingClientRect();
    var tw = tip.offsetWidth;
    var th = tip.offsetHeight;
    var x = Math.min(Math.max(8, r.left), win.innerWidth - tw - 8);
    var y = r.top - th - 8;
    if (y < 8) y = Math.min(r.bottom + 8, win.innerHeight - th - 8);
    tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  };

  Widget.prototype.hideAltTooltip = function () {
    this.altTarget = null;
    if (this.els.tooltip) this.els.tooltip.hidden = true;
  };

  // ---- rendering ------------------------------------------------------------

  Widget.prototype.render = function () {
    if (!this.shadow) return;
    var s = this.state;
    var shadow = this.shadow;
    TILES.forEach(function (tile) {
      var btn = shadow.querySelector('[data-tile="' + tile.id + '"]');
      if (!btn) return;
      var on = tile.key === 'contrast' ? s.contrast === tile.value : !!s[tile.key];
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (this.els.fontValue) {
      this.els.fontValue.textContent = Math.round((1 + s.fontStep * FONT_STEP) * 100) + '%';
      this.els.fontDec.setAttribute('aria-disabled', s.fontStep <= FONT_MIN ? 'true' : 'false');
      this.els.fontInc.setAttribute('aria-disabled', s.fontStep >= FONT_MAX ? 'true' : 'false');
    }
    if (this.els.badge) this.els.badge.hidden = isDefaultState(s);
  };

  // ---- events API -----------------------------------------------------------

  Widget.prototype.on = function (name, fn) {
    if (!this.listeners[name] || typeof fn !== 'function') return function () {};
    var list = this.listeners[name];
    list.push(fn);
    return function () {
      var i = list.indexOf(fn);
      if (i !== -1) list.splice(i, 1);
    };
  };

  Widget.prototype.emit = function (name, payload) {
    (this.listeners[name] || []).slice().forEach(function (fn) {
      try { fn(payload); } catch (e) { setTimeout(function () { throw e; }); }
    });
  };

  // ---- teardown -------------------------------------------------------------

  Widget.prototype.destroy = function () {
    if (this.destroyed) return;
    this.close(false);
    this.destroyed = true;
    if (this.onReady) document.removeEventListener('DOMContentLoaded', this.onReady);
    if (this.htmlObserver) this.htmlObserver.disconnect();
    // Undo everything applied to the page, without touching saved settings.
    var saved = this.state;
    this.state = assign({}, DEFAULT_STATE);
    this.pageStyle.remove();
    if (this.domReady) this.applyDomFeatures(saved);
    this.scaler.stopObserving();
    this.unbindScaleListeners();
    this.cleanups.forEach(function (fn) { fn(); });
    this.cleanups = [];
    if (this.host && this.host.parentNode) this.host.parentNode.removeChild(this.host);
    this.host = null;
    this.shadow = null;
    this.els = {};
  };

  // ---------------------------------------------------------------------------
  // Public API (singleton)
  // ---------------------------------------------------------------------------

  var instance = null;

  function readScriptOptions(script) {
    if (!script || !script.dataset) return {};
    var d = script.dataset;
    var o = {};
    ['lang', 'position', 'primaryColor', 'hotkey', 'storageKey', 'statementUrl', 'statementTarget', 'nonce'].forEach(function (k) {
      if (d[k]) o[k] = d[k];
    });
    ['buttonSize', 'offsetX', 'offsetY', 'zIndex'].forEach(function (k) { if (d[k]) o[k] = d[k]; });
    if (d.persist) o.persist = d.persist !== 'false';
    if (d.showButton) o.showButton = d.showButton !== 'false';
    if (d.trigger) o.trigger = d.trigger;
    if (d.features) o.features = d.features.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!o.nonce && script.nonce) o.nonce = script.nonce;
    return o;
  }

  var api = {
    version: VERSION,
    features: ALL_FEATURES.slice(),

    /** Create (or re-create with new options) the widget. Returns the API. */
    init: function (options) {
      if (!HAS_DOM) return api;
      var listeners = instance ? instance.listeners : null;
      if (instance) instance.destroy();
      var opts = assign({}, DEFAULT_OPTIONS, options || {});
      instance = new Widget(opts);
      if (listeners) instance.listeners = listeners; // keep subscriptions across re-init
      return api;
    },
    destroy: function () {
      if (instance) instance.destroy();
      instance = null;
    },
    open: function () { if (instance) instance.open(); },
    close: function () { if (instance) instance.close(true); },
    toggle: function () { if (instance) instance.toggle(); },
    reset: function () { if (instance) instance.reset(false); },
    isOpen: function () { return !!(instance && instance.isOpen); },
    /**
     * Switch the widget's language (e.g. when the site's language changes), keeping its settings.
     * Languages without built-in texts fall back to English, unless `texts` gives that language's texts.
     */
    setLang: function (lang, texts) { if (instance) instance.setLang(lang, texts); },
    /** Set one setting, e.g. set('contrast', 'dark'), set('fontStep', 3), set('links', true). */
    set: function (key, value) {
      if (!instance) return;
      if (isPlainObject(key)) { instance.setState(key); return; }
      if (!Object.prototype.hasOwnProperty.call(DEFAULT_STATE, key)) return;
      var patch = {};
      patch[key] = value;
      instance.setState(patch);
    },
    getState: function () { return assign({}, instance ? instance.state : DEFAULT_STATE); },
    on: function (name, fn) { return instance ? instance.on(name, fn) : function () {}; }
  };

  // Auto-init when loaded with a plain <script> tag, unless data-auto-init="false"
  // or window.MashlomA11yConfig.autoInit === false.
  if (HAS_DOM && isScriptTag) {
    var globalCfg = isPlainObject(win.MashlomA11yConfig) ? win.MashlomA11yConfig : {};
    var scriptOpts = readScriptOptions(CURRENT_SCRIPT);
    var auto = !(CURRENT_SCRIPT && CURRENT_SCRIPT.dataset && CURRENT_SCRIPT.dataset.autoInit === 'false') && globalCfg.autoInit !== false;
    if (auto) {
      try {
        api.init(assign({}, globalCfg, scriptOpts));
      } catch (e) {
        // Never break the host page.
        if (win.console && win.console.error) win.console.error('[mashlom-a11y] init failed', e);
      }
    }
  }

  return api;
});
