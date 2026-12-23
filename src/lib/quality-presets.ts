import type { EncodeOptions } from '#/types/image.ts'
import { DEFAULT_QUALITY, qualityPercent } from '#/lib/compress.ts'
import { formatMeta } from '#/lib/convert.ts'

export const QUALITY_PRESETS = [
  {
    value: 'smallest',
    label: 'Smallest',
    quality: 0.6,
    hint: 'Fine detail may soften.',
  },
  {
    value: 'balanced',
    label: 'Balanced',
    quality: DEFAULT_QUALITY,
    hint: 'A good fit for most photos.',
  },
  {
    value: 'best',
    label: 'Best',
    quality: 0.92,
    hint: 'Keeps the most detail in a larger file.',
  },
] as const

export type QualityPreset = (typeof QUALITY_PRESETS)[number]['value']

/** Which preset the options amount to, and what to say about them. */
export function describeQuality(encode: EncodeOptions): {
  preset: QualityPreset | null
  hint: string
  applies: boolean
} {
  const meta = formatMeta(encode.format)
  if (!meta.lossy)
    return {
      preset: null,
      hint: `${meta.label} keeps every pixel, so there is no quality to set.`,
      applies: false,
    }
  if (encode.lossless)
    return {
      preset: null,
      hint: 'Lossless is on, so every pixel is kept.',
      applies: true,
    }
  if (encode.auto)
    return {
      preset: null,
      hint: 'Auto quality is choosing for you.',
      applies: true,
    }
  const percent = qualityPercent(encode.quality)
  const match = QUALITY_PRESETS.find(
    (preset) => qualityPercent(preset.quality) === percent,
  )
  return match
    ? { preset: match.value, hint: match.hint, applies: true }
    : { preset: null, hint: `Custom quality, ${percent}.`, applies: true }
}

/** Choosing a preset takes over from auto quality and lossless. */
export function applyPreset(
  encode: EncodeOptions,
  value: QualityPreset,
): EncodeOptions {
  const preset = QUALITY_PRESETS.find((candidate) => candidate.value === value)
  if (!preset) return encode
  return {
    ...encode,
    quality: preset.quality,
    auto: undefined,
    lossless: false,
  }
}
