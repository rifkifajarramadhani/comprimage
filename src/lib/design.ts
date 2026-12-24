/**
 * Visual designs the app can wear. A design is a complete look (palette, type,
 * geometry) and is independent of the light/dark theme: every design supplies
 * both registers.
 *
 * To add one: list it here, add `src/styles/designs/<id>.css` scoped to
 * `[data-design='<id>']`, and import that file in styles.css.
 */
export const DESIGNS = [
  {
    id: 'terminal',
    label: 'Quiet Studio',
    /** theme-color meta content per register (matches the design's canvas). */
    themeColor: { light: '#fdfcfc', dark: '#171514' },
  },
  {
    id: 'blocks',
    label: 'Blocks',
    themeColor: { light: '#0b3c5d', dark: '#0b3c5d' },
  },
] as const

export type DesignId = (typeof DESIGNS)[number]['id']

/** A visitor's saved choice. `auto` follows the site-wide default. */
export type DesignPreference = 'auto' | DesignId

/** Design baked into the prerendered HTML; /site-config.js can override it. */
export const DEFAULT_DESIGN: DesignId = 'terminal'

/** localStorage key read by the no-FOUC inline script in __root.tsx. */
export const DESIGN_STORAGE_KEY = 'comprimage-design'

/** Attribute on <html> that the design stylesheets are scoped to. */
export const DESIGN_ATTR = 'data-design'

export function isDesignId(value: unknown): value is DesignId {
  return DESIGNS.some((design) => design.id === value)
}

export function isDesignPreference(value: unknown): value is DesignPreference {
  return value === 'auto' || isDesignId(value)
}

declare global {
  interface Window {
    /** Set by /site-config.js, which operators edit on the running server. */
    __COMPRIMAGE_SITE__?: { design?: unknown }
  }
}

/** The site-wide design, or the build's own when none is configured. */
export function siteDesign(): DesignId {
  const configured =
    typeof window === 'undefined'
      ? undefined
      : window.__COMPRIMAGE_SITE__?.design
  return isDesignId(configured) ? configured : DEFAULT_DESIGN
}

/** Resolve a preference: the visitor's own choice, then the site default. */
export function resolveDesign(pref: DesignPreference): DesignId {
  return isDesignId(pref) ? pref : siteDesign()
}

/** Mirror the preference into the key the pre-paint script reads. */
export function cacheDesignPreference(pref: DesignPreference): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(DESIGN_STORAGE_KEY, pref)
  } catch {
    // Storage can throw in private mode or when disabled; the choice just
    // won't persist.
  }
}

/** Put a design on the document. Safe to call on the server. */
export function applyDesign(pref: DesignPreference): DesignId {
  const resolved = resolveDesign(pref)
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute(DESIGN_ATTR, resolved)
  }
  return resolved
}

/** The browser-chrome colours of the design currently on the document. */
export function activeThemeColor(): { light: string; dark: string } {
  const active = document.documentElement.getAttribute(DESIGN_ATTR)
  return (
    DESIGNS.find((design) => design.id === active) ??
    DESIGNS.find((design) => design.id === DEFAULT_DESIGN) ??
    DESIGNS[0]
  ).themeColor
}
