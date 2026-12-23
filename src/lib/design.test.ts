// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import type { DesignPreference } from './design.ts'
import {
  applyDesign,
  cacheDesignPreference,
  DEFAULT_DESIGN,
  DESIGN_STORAGE_KEY,
  isDesignPreference,
  resolveDesign,
} from './design.ts'
import { DEFAULT_SETTINGS, sanitizeSettings } from './settings.ts'
import { applyTheme } from './theme.ts'

const root = document.documentElement

beforeEach(() => {
  localStorage.clear()
  root.removeAttribute('data-design')
  document.head.innerHTML = ''
  window.__COMPRIMAGE_SITE__ = undefined
})

describe('applyDesign', () => {
  it('applies a chosen design and the default for auto', () => {
    expect(applyDesign('terminal')).toBe('terminal')
    expect(root.getAttribute('data-design')).toBe('terminal')
    expect(applyDesign('auto')).toBe(DEFAULT_DESIGN)
  })

  it('falls back when a saved design no longer exists', () => {
    expect(isDesignPreference('retired')).toBe(false)
    expect(applyDesign('retired' as DesignPreference)).toBe(DEFAULT_DESIGN)
    expect(sanitizeSettings({ design: 'retired' }, 4).design).toBe(
      DEFAULT_SETTINGS.design,
    )
  })

  it('ignores an unknown or malformed site-wide design', () => {
    for (const design of ['nope', 42, undefined]) {
      window.__COMPRIMAGE_SITE__ = { design }
      expect(resolveDesign('auto')).toBe(DEFAULT_DESIGN)
    }
  })

  it('persists the preference for the pre-paint script', () => {
    cacheDesignPreference('terminal')
    expect(localStorage.getItem(DESIGN_STORAGE_KEY)).toBe('terminal')
  })

  it('drives theme-color from the active design', () => {
    document.head.innerHTML = '<meta name="theme-color" content="">'
    applyDesign('terminal')
    applyTheme('dark')
    expect(document.querySelector('meta')?.content).toBe('#171514')
  })
})
