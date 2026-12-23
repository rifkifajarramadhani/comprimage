import { describe, expect, it } from 'vitest'
import type { ResizeOptions } from '#/types/image.ts'
import { computeDimensions } from './resize.ts'
import {
  activeUpscalePreset,
  applyUpscalePreset,
  enlarges,
  fitUpscale,
  presetFits,
} from './upscale-presets.ts'

const source = { width: 1000, height: 800 }
const options: ResizeOptions = {
  mode: 'width',
  value: 1280,
  keepAspectRatio: false,
  secondaryValue: 50,
  preventUpscaling: true,
  upscaleStyle: 'pixel-art',
}

describe('upscale presets', () => {
  it('enlarges both axes even when upscaling was prevented', () => {
    const next = applyUpscalePreset(options, '3')
    expect(computeDimensions(source, next)).toEqual({
      width: 3000,
      height: 2400,
    })
    expect(next.upscaleStyle).toBe('pixel-art')
    expect(activeUpscalePreset(next)).toBe('3')
  })
  it('matches no preset once the size or guard changes', () => {
    const next = applyUpscalePreset(options, '2')
    expect(activeUpscalePreset({ ...next, value: 250 })).toBeNull()
    expect(activeUpscalePreset({ ...next, mode: 'width' })).toBeNull()
    expect(activeUpscalePreset({ ...next, preventUpscaling: true })).toBeNull()
  })
  it('allows a preset up to exactly the output limit', () => {
    expect(presetFits({ width: 1250, height: 1250 }, '4')).toBe(true)
    expect(presetFits({ width: 1251, height: 1250 }, '4')).toBe(false)
    expect(presetFits({ width: 1251, height: 1250 }, '3')).toBe(true)
  })
  it('lowers a preset to the largest one the image allows', () => {
    const chosen = applyUpscalePreset(options, '4')
    const fitted = (width: number, height: number) =>
      activeUpscalePreset(fitUpscale({ width, height }, chosen))
    expect(fitted(1000, 1000)).toBe('4')
    expect(fitted(1600, 1200)).toBe('3')
    expect(fitted(2400, 1800)).toBe('2')
    // Nothing fits: keep the choice so the limit is reported, not hidden.
    expect(fitUpscale({ width: 4000, height: 3000 }, chosen)).toBe(chosen)
  })
  it('knows whether the current options enlarge the image', () => {
    expect(enlarges(source, options)).toBe(false)
    expect(enlarges(source, { ...options, preventUpscaling: false })).toBe(true)
    expect(enlarges({ width: 4000, height: 3000 }, options)).toBe(false)
  })
})
