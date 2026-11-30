// Types for @mashlom.me/a11y. Keep in sync with DEFAULT_OPTIONS, DEFAULT_STATE and `api` in mashlom-a11y.js.

export type MashlomA11yFeature =
  | 'fontSize'
  | 'contrastDark'
  | 'contrastLight'
  | 'invert'
  | 'grayscale'
  | 'links'
  | 'headings'
  | 'readableFont'
  | 'textSpacing'
  | 'stopAnimations'
  | 'bigCursor'
  | 'focus'
  | 'readingGuide'
  | 'altText'

export type MashlomA11yPosition = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'middle-left' | 'middle-right'

export interface MashlomA11yState {
  /** Text size step: -2..10, each step is 10%. */
  fontStep: number
  contrast: 'none' | 'dark' | 'light' | 'invert'
  grayscale: boolean
  links: boolean
  headings: boolean
  readableFont: boolean
  textSpacing: boolean
  stopAnimations: boolean
  bigCursor: boolean
  focus: boolean
  readingGuide: boolean
  altText: boolean
}

export interface MashlomA11yStatement {
  /** A link to your own statement page or document. When set, the menu links to it instead of showing a statement. */
  url?: string
  organization?: string
  coordinator?: { name?: string; phone?: string; email?: string }
  /** Shown as "Statement last updated: …". */
  updated?: string
  /** Replaces the default introduction paragraph. */
  intro?: string
  /** Trusted HTML added to the built-in statement. */
  extraHtml?: string
}

export interface MashlomA11yOptions {
  /** 'he' (default) or 'en'. Other languages use English unless `texts` gives their words. */
  lang?: string
  /** Override any UI text (and `dir: 'ltr' | 'rtl'`). */
  texts?: Record<string, string> | null
  position?: MashlomA11yPosition
  offsetX?: number | string | null
  offsetY?: number | string | null
  buttonSize?: number | string | null
  primaryColor?: string | null
  zIndex?: number
  /** Which controls to show; null = all. */
  features?: MashlomA11yFeature[] | null
  /** The built-in statement view (an object), or a URL string. */
  statement?: MashlomA11yStatement | string | null
  /** A link to the accessibility statement (a page or a PDF). Shorthand for `statement: { url }`. */
  statementUrl?: string | null
  /** Where the statement link opens, e.g. '_blank' (adds rel="noopener noreferrer" and an "opens in a new tab" hint). */
  statementTarget?: string | null
  persist?: boolean
  storageKey?: string
  /** e.g. 'alt+shift+a' */
  hotkey?: string | null
  showButton?: boolean
  /** A CSS selector or element in the page that opens the menu. */
  trigger?: string | Element | null
  /** SVG markup replacing the default icon. */
  icon?: string | null
  /** Extra CSS for the widget's shadow root. */
  css?: string
  /** CSP nonce for the <style> fallback. */
  nonce?: string | null
  onChange?: ((state: MashlomA11yState) => void) | null
}

export interface MashlomA11yApi {
  readonly version: string
  readonly features: MashlomA11yFeature[]
  /** Create (or re-create with new options) the widget. */
  init(options?: MashlomA11yOptions): MashlomA11yApi
  destroy(): void
  open(): void
  close(): void
  toggle(): void
  reset(): void
  isOpen(): boolean
  /** Switch the widget's language (e.g. when the site's language changes), keeping its settings. */
  setLang(lang: string, texts?: Record<string, string> | null): void
  set<K extends keyof MashlomA11yState>(key: K, value: MashlomA11yState[K]): void
  set(patch: Partial<MashlomA11yState>): void
  getState(): MashlomA11yState
  on(event: 'change', fn: (state: MashlomA11yState) => void): () => void
  on(event: 'open' | 'close', fn: () => void): () => void
}

declare const MashlomA11y: MashlomA11yApi
export default MashlomA11y

declare global {
  interface Window {
    MashlomA11y?: MashlomA11yApi
    MashlomA11yConfig?: MashlomA11yOptions & { autoInit?: boolean }
  }
}
