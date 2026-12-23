import type { ResizeOptions, UpscaleStyle } from '#/types/image.ts'
import { MAX_IMAGE_PIXELS } from './image-limits.ts'
import type { Dimensions } from './resize.ts'
import { computeDimensions } from './resize.ts'
import { isUpscale } from './upscale.ts'

export type UpscalePreset = '2' | '3' | '4'

export const UPSCALE_PRESETS: ReadonlyArray<{
  value: UpscalePreset
  label: string
}> = [
  { value: '2', label: '2×' },
  { value: '3', label: '3×' },
  { value: '4', label: '4×' },
]

export const UPSCALE_STYLES: ReadonlyArray<{
  value: UpscaleStyle
  label: string
}> = [
  { value: 'photo', label: 'Photo' },
  { value: 'pixel-art', label: 'Pixel art' },
]

/** Whether the enlarged image stays within the output pixel limit. */
export function presetFits(source: Dimensions, preset: UpscalePreset): boolean {
  const scale = Number(preset)
  return source.width * source.height * scale * scale <= MAX_IMAGE_PIXELS
}

/** Choosing an enlargement is explicit, so it lifts the upscaling guard. */
export function applyUpscalePreset(
  options: ResizeOptions,
  preset: UpscalePreset,
): ResizeOptions {
  return {
    ...options,
    mode: 'percentage',
    value: Number(preset) * 100,
    preventUpscaling: false,
  }
}

/** The preset the options amount to, or null when they match none. */
export function activeUpscalePreset(
  options: ResizeOptions,
): UpscalePreset | null {
  if (options.mode !== 'percentage' || options.preventUpscaling) return null
  return (
    UPSCALE_PRESETS.find(({ value }) => Number(value) * 100 === options.value)
      ?.value ?? null
  )
}

/**
 * Lower a chosen preset to the largest one this image allows. Options that
 * match no preset, and images too large for any, are returned unchanged.
 */
export function fitUpscale(
  source: Dimensions,
  options: ResizeOptions,
): ResizeOptions {
  const active = activeUpscalePreset(options)
  if (!active || presetFits(source, active)) return options
  const largest = [...UPSCALE_PRESETS]
    .reverse()
    .find(({ value }) => presetFits(source, value))
  return largest ? applyUpscalePreset(options, largest.value) : options
}

/** Whether these options enlarge this image, so the style has an effect. */
export function enlarges(source: Dimensions, options: ResizeOptions): boolean {
  return isUpscale(source, computeDimensions(source, options))
}
