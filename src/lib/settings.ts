import type { OutputFormat } from '#/types/image.ts'
import type { DesignPreference } from '#/lib/design.ts'
import { isDesignPreference } from '#/lib/design.ts'
import { DEFAULT_QUALITY } from '#/lib/compress.ts'
import { FORMATS } from '#/lib/convert.ts'

/** User-facing theme preference. `system` follows the OS setting. */
export type ThemePreference = 'system' | 'light' | 'dark'

const VALID_THEMES: ReadonlySet<string> = new Set<ThemePreference>([
  'system',
  'light',
  'dark',
])
const VALID_FORMATS: ReadonlySet<string> = new Set(FORMATS.map((f) => f.format))

export const MIN_QUALITY = 0.05
export const MAX_QUALITY = 1

/** Persisted application preferences (see stores/settings-store.ts). */
export interface AppSettings {
  theme: ThemePreference
  /** Visual design; `auto` follows the site-wide default. */
  design: DesignPreference
  /** Number of Web Workers in the processing pool. */
  concurrency: number
  /** Default output format seeded into the tool controls. */
  defaultFormat: OutputFormat
  /** Default encode quality (0–1) seeded into the tool controls. */
  defaultQuality: number
  /** Default for the resize "prevent upscaling" toggle. */
  preventUpscale: boolean
}

/** Hard ceiling on the worker pool regardless of the machine's core count. */
export const MAX_CONCURRENCY = 8

/** Deterministic fallback worker count used during SSR and before hydration. */
export const FALLBACK_CONCURRENCY = 4

/**
 * The device's suggested worker count: hardware concurrency clamped to
 * [1, MAX_CONCURRENCY]. Falls back to {@link FALLBACK_CONCURRENCY} when the API
 * is unavailable (SSR/old).
 */
export function maxConcurrency(): number {
  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : FALLBACK_CONCURRENCY
  return clampConcurrency(cores, MAX_CONCURRENCY)
}

/** Clamp a requested worker count to [1, max], coercing non-finite input. */
export function clampConcurrency(
  n: number,
  max: number = MAX_CONCURRENCY,
): number {
  if (!Number.isFinite(n)) return 1
  return Math.max(1, Math.min(Math.floor(n), Math.max(1, Math.floor(max))))
}

/** Clamp an encode quality value to [MIN_QUALITY, MAX_QUALITY]. */
export function clampQuality(q: number): number {
  if (!Number.isFinite(q)) return DEFAULT_QUALITY
  return Math.min(MAX_QUALITY, Math.max(MIN_QUALITY, q))
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && VALID_THEMES.has(value)
}

export function isOutputFormat(value: unknown): value is OutputFormat {
  return typeof value === 'string' && VALID_FORMATS.has(value)
}

/**
 * Validate an untrusted persisted settings payload (e.g. from localStorage)
 * and fall back to safe defaults for any invalid or out-of-range fields.
 */
export function sanitizeSettings(
  raw: unknown,
  maxWorkers: number = maxConcurrency(),
): AppSettings {
  const candidate =
    typeof raw === 'object' && raw !== null
      ? (raw as Record<string, unknown>)
      : {}
  return {
    theme: isThemePreference(candidate.theme)
      ? candidate.theme
      : DEFAULT_SETTINGS.theme,
    design: isDesignPreference(candidate.design)
      ? candidate.design
      : DEFAULT_SETTINGS.design,
    concurrency:
      typeof candidate.concurrency === 'number' &&
      Number.isFinite(candidate.concurrency)
        ? clampConcurrency(candidate.concurrency, maxWorkers)
        : clampConcurrency(DEFAULT_SETTINGS.concurrency, maxWorkers),
    defaultFormat: isOutputFormat(candidate.defaultFormat)
      ? candidate.defaultFormat
      : DEFAULT_SETTINGS.defaultFormat,
    defaultQuality:
      typeof candidate.defaultQuality === 'number'
        ? clampQuality(candidate.defaultQuality)
        : DEFAULT_SETTINGS.defaultQuality,
    preventUpscale:
      typeof candidate.preventUpscale === 'boolean'
        ? candidate.preventUpscale
        : DEFAULT_SETTINGS.preventUpscale,
  }
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  design: 'auto',
  concurrency: maxConcurrency(),
  defaultFormat: 'image/webp',
  defaultQuality: DEFAULT_QUALITY,
  preventUpscale: true,
}
