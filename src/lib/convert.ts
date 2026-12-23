import type { OutputFormat } from '#/types/image.ts'

interface FormatMeta {
  format: OutputFormat
  label: string
  ext: string
  /** Whether the format is lossy by default (has a meaningful quality knob). */
  lossy: boolean
  /** Whether the format additionally supports a lossless encode mode. */
  canLossless: boolean
  /** Whether chroma subsampling is a meaningful knob for this format. */
  hasSubsampling: boolean
  /**
   * Whether the format needs the WASM codec path (no native canvas encoder).
   * AVIF/JXL are only encodable via @jsquash, so they are gated on WASM support.
   */
  requiresWasm: boolean
}

/**
 * Output formats offered by the toolkit. AVIF and JPEG XL require the WASM
 * codecs (no native canvas encoder) and are filtered by runtime support.
 */
export const FORMATS: Array<FormatMeta> = [
  {
    format: 'image/jpeg',
    label: 'JPG',
    ext: 'jpg',
    lossy: true,
    canLossless: false,
    hasSubsampling: true,
    requiresWasm: false,
  },
  {
    format: 'image/png',
    label: 'PNG',
    ext: 'png',
    lossy: false,
    canLossless: true,
    hasSubsampling: false,
    requiresWasm: false,
  },
  {
    format: 'image/webp',
    label: 'WebP',
    ext: 'webp',
    lossy: true,
    canLossless: true,
    hasSubsampling: false,
    requiresWasm: false,
  },
  {
    format: 'image/avif',
    label: 'AVIF',
    ext: 'avif',
    lossy: true,
    canLossless: true,
    hasSubsampling: true,
    requiresWasm: true,
  },
  {
    format: 'image/jxl',
    label: 'JPEG XL',
    ext: 'jxl',
    lossy: true,
    canLossless: true,
    hasSubsampling: false,
    requiresWasm: true,
  },
]

export function formatMeta(format: OutputFormat): FormatMeta {
  return FORMATS.find((f) => f.format === format) ?? FORMATS[0]
}

export function isLossy(format: OutputFormat): boolean {
  return formatMeta(format).lossy
}

/** Human-readable label for a source MIME type, e.g. "image/jpeg" -> "JPG". */
export function sourceFormatLabel(type: string): string {
  const value = type.split('/')[1] ?? type
  return value === 'jpeg' ? 'JPG' : value.toUpperCase()
}

// Strip ASCII control chars and Unicode bidi/isolate controls (Trojan Source /
// filename spoofing), plus path separators and Windows-reserved characters.
const CONTROL_AND_BIDI =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping control characters is the point
  /[\u0000-\u001F\u007F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g
const UNSAFE_FILENAME_CHARS = /[<>:"/\\|?*]+/g
const WINDOWS_RESERVED_BASENAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i
const MAX_FILENAME_LENGTH = 200

/**
 * Reduce an untrusted filename to a safe single-segment basename free of path
 * traversal (`../`, `..\`), control/bidi-override characters, Windows-illegal
 * characters, and reserved device names.
 */
export function sanitizeFilename(filename: string, fallback = 'image'): string {
  const leaf = filename.split(/[/\\]/).pop() ?? ''
  let clean = leaf
    .replace(CONTROL_AND_BIDI, '')
    .replace(UNSAFE_FILENAME_CHARS, '-')
    .trim()
    .replace(/^\.+/, '')
    .replace(/[. ]+$/, '')

  if (!clean) clean = fallback

  const dot = clean.lastIndexOf('.')
  const stem = dot > 0 ? clean.slice(0, dot) : clean
  const ext = dot > 0 ? clean.slice(dot) : ''

  const safeStem = WINDOWS_RESERVED_BASENAME.test(stem) ? `_${stem}` : stem
  const maxStemLength = Math.max(1, MAX_FILENAME_LENGTH - ext.length)
  return `${safeStem.slice(0, maxStemLength)}${ext}`
}

/** Replace a filename's extension with the output format's extension. */
export function withExtension(filename: string, format: OutputFormat): string {
  const safe = sanitizeFilename(filename, 'image')
  const base = safe.replace(/\.[^.]+$/, '') || 'image'
  const ext = formatMeta(format).ext
  const guarded = WINDOWS_RESERVED_BASENAME.test(base) ? `_${base}` : base
  const maxBaseLength = Math.max(1, MAX_FILENAME_LENGTH - ext.length - 1)
  return `${guarded.slice(0, maxBaseLength)}.${ext}`
}
