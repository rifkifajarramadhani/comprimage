// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  MAX_QUALITY,
  MIN_QUALITY,
  clampConcurrency,
  clampQuality,
  sanitizeSettings,
} from './settings.ts'
import type { ThemePreference } from './settings.ts'
import { applyTheme, resolveTheme } from './theme.ts'
import { createSeoHead } from './seo.ts'

describe('clampConcurrency', () => {
  it('keeps an in-range value', () => {
    expect(clampConcurrency(3, 8)).toBe(3)
  })

  it('clamps below 1 up to 1', () => {
    expect(clampConcurrency(0, 8)).toBe(1)
    expect(clampConcurrency(-4, 8)).toBe(1)
  })

  it('clamps above the max down to the max', () => {
    expect(clampConcurrency(20, 8)).toBe(8)
  })

  it('floors fractional values', () => {
    expect(clampConcurrency(3.9, 8)).toBe(3)
  })

  it('falls back to 1 for non-finite input', () => {
    expect(clampConcurrency(NaN, 8)).toBe(1)
    expect(clampConcurrency(Infinity, 8)).toBe(1)
  })

  it('treats a max below 1 as 1', () => {
    expect(clampConcurrency(5, 0)).toBe(1)
  })
})

describe('clampQuality and sanitizeSettings', () => {
  it('clamps quality into [MIN_QUALITY, MAX_QUALITY] and guards non-finite values', () => {
    expect(clampQuality(0.75)).toBe(0.75)
    expect(clampQuality(-10)).toBe(MIN_QUALITY)
    expect(clampQuality(42)).toBe(MAX_QUALITY)
    expect(clampQuality(NaN)).toBe(DEFAULT_SETTINGS.defaultQuality)
    expect(clampQuality(Infinity)).toBe(DEFAULT_SETTINGS.defaultQuality)
  })

  it('sanitizes tampered or malformed persisted settings', () => {
    const clean = sanitizeSettings(
      {
        theme: 'dark invalid-token',
        concurrency: 9999,
        defaultFormat: 'image/svg+xml',
        defaultQuality: -50,
        preventUpscale: 'yes',
      },
      4,
    )
    expect(clean).toEqual({
      theme: DEFAULT_SETTINGS.theme,
      design: DEFAULT_SETTINGS.design,
      concurrency: 4,
      defaultFormat: DEFAULT_SETTINGS.defaultFormat,
      defaultQuality: MIN_QUALITY,
      preventUpscale: DEFAULT_SETTINGS.preventUpscale,
    })
  })

  it('falls back safely when persisted payload is null or non-object', () => {
    expect(sanitizeSettings(null, 4)).toEqual({
      ...DEFAULT_SETTINGS,
      concurrency: clampConcurrency(DEFAULT_SETTINGS.concurrency, 4),
    })
    expect(sanitizeSettings('corrupted', 4)).toEqual({
      ...DEFAULT_SETTINGS,
      concurrency: clampConcurrency(DEFAULT_SETTINGS.concurrency, 4),
    })
  })

  it('prevents invalid theme tokens from crashing applyTheme', () => {
    const invalid = 'dark bad token' as unknown as ThemePreference
    expect(['light', 'dark']).toContain(resolveTheme(invalid))
    expect(() => applyTheme(invalid)).not.toThrow()
    expect(document.documentElement.getAttribute('data-theme-pref')).toBe(
      'system',
    )
  })

  it('escapes HTML-closing tags in emitted JSON-LD scripts', () => {
    const head = createSeoHead({
      path: '/test',
      title: 'Test',
      description: 'Desc',
      breadcrumb: '</script><script>alert(1)</script>',
    })
    const script = head.scripts?.[0]?.children ?? ''
    expect(script).not.toContain('</script>')
    expect(JSON.parse(script).itemListElement[1].name).toBe(
      '</script><script>alert(1)</script>',
    )
  })
})
