import type { EncodeOptions, OutputFormat } from '#/types/image.ts'
import type { AnyCanvas } from './canvas.ts'
import {
  canvasToBlob,
  getImageData,
  imageDataToCanvas,
  releaseCanvas,
} from './canvas.ts'
import { DEFAULT_EFFORT, DEFAULT_QUALITY } from './compress.ts'
import { formatMeta } from './convert.ts'
import { ssim } from './ssim.ts'

/**
 * WASM-codec encoders (@jsquash). These beat the browser's native
 * `canvas.toBlob` encoders on quality-per-byte — MozJPEG, libwebp, libaom
 * (AVIF), OxiPNG, and libjxl — and expose effort/lossless/subsampling knobs the
 * platform never did. They also let us *encode* AVIF and JPEG-XL in browsers
 * whose canvas can't.
 *
 * Each codec's `.wasm` is fetched lazily on first use via a dynamic `import()`,
 * so a session that only makes WebP never downloads the AVIF/JXL binaries. Vite
 * resolves each codec's `import.meta.url`-relative wasm as an asset (this relies
 * on the `optimizeDeps.exclude` entries in vite.config.ts).
 *
 * If a codec fails to load (offline first-run, unsupported engine), the caller
 * falls back to native `canvasToBlob` — see {@link encodeCanvas}.
 */

/** 0–1 effort → integer in [min, max]. Higher effort = more work = smaller file. */
function scaleEffort(effort: number, min: number, max: number): number {
  const safe = Number.isFinite(effort) ? effort : DEFAULT_EFFORT
  const clamped = Math.min(1, Math.max(0, safe))
  return Math.round(min + clamped * (max - min))
}

/**
 * OxiPNG level (1–6) for an image. An effort the user chose is always followed.
 * Otherwise large images drop to a lower level: past 10 MP, level 4 measured
 * 6–10 times slower than level 1 for files only about 3% smaller at best.
 */
export function pngLevel(effort: number | undefined, pixels: number): number {
  if (effort !== undefined) return scaleEffort(effort, 1, 6)
  if (pixels > 10_000_000) return 1
  if (pixels > 4_000_000) return 2
  return 4
}

function clampUnitQuality(quality: number): number {
  const safe = Number.isFinite(quality) ? quality : DEFAULT_QUALITY
  return Math.min(1, Math.max(0, safe))
}

function toBlob(buffer: ArrayBuffer, type: OutputFormat): Blob {
  return new Blob([buffer], { type })
}

async function encodeWithCodec(
  data: ImageData,
  opts: EncodeOptions,
): Promise<Blob> {
  const quality = Math.round(clampUnitQuality(opts.quality) * 100)
  const effort = opts.effort ?? DEFAULT_EFFORT
  const lossless = opts.lossless ?? false
  const wants444 = opts.subsampling === '444'

  switch (opts.format) {
    case 'image/jpeg': {
      const { default: encode } = await import('@jsquash/jpeg/encode')
      // chroma_subsample: 1 = 4:4:4 (no subsampling), 2 = 4:2:0.
      const buffer = await encode(data, {
        quality,
        auto_subsample: false,
        chroma_subsample: wants444 ? 1 : 2,
        progressive: true,
        optimize_coding: true,
      })
      return toBlob(buffer, 'image/jpeg')
    }
    case 'image/webp': {
      const { default: encode } = await import('@jsquash/webp/encode')
      const buffer = await encode(data, {
        quality,
        lossless: lossless ? 1 : 0,
        method: scaleEffort(effort, 0, 6),
      })
      return toBlob(buffer, 'image/webp')
    }
    case 'image/avif': {
      const { default: encode } = await import('@jsquash/avif/encode')
      // subsample: 1 = 4:2:0, 3 = 4:4:4. speed: 0 slowest/best … 10 fastest.
      const buffer = await encode(data, {
        quality,
        lossless,
        subsample: wants444 ? 3 : 1,
        speed: scaleEffort(1 - effort, 0, 9),
      })
      return toBlob(buffer, 'image/avif')
    }
    case 'image/jxl': {
      const { default: encode } = await import('@jsquash/jxl/encode')
      const buffer = await encode(data, {
        quality,
        lossless,
        effort: scaleEffort(effort, 1, 9),
      })
      return toBlob(buffer, 'image/jxl')
    }
    case 'image/png': {
      // OxiPNG accepts ImageData directly via `optimise_raw`, avoiding a
      // redundant PNG encode/decode round-trip and the extra @jsquash/png WASM.
      const { default: optimise } = await import('@jsquash/oxipng/optimise')
      const buffer = await optimise(data, {
        level: pngLevel(opts.effort, data.width * data.height),
      })
      return toBlob(buffer, 'image/png')
    }
  }
}

type LossyFormat = Exclude<OutputFormat, 'image/png'>

/** Decode an encoded blob back to pixels (for the auto-mode SSIM comparison). */
async function decodeBlob(blob: Blob, format: LossyFormat): Promise<ImageData> {
  const buffer = await blob.arrayBuffer()
  switch (format) {
    case 'image/jpeg':
      return (await import('@jsquash/jpeg/decode')).default(buffer)
    case 'image/webp':
      return (await import('@jsquash/webp/decode')).default(buffer)
    case 'image/avif': {
      const data = await (await import('@jsquash/avif/decode')).default(buffer)
      if (!data) throw new Error('AVIF decode returned no data.')
      return data
    }
    case 'image/jxl':
      return (await import('@jsquash/jxl/decode')).default(buffer)
  }
}

/** Bounds and iteration cap for the target-quality binary search. */
const AUTO_MIN_Q = 0.4
const AUTO_MAX_Q = 0.95
const AUTO_ITERATIONS = 6

/**
 * Find the smallest quality whose re-encode still scores at/above the target
 * SSIM, by binary-searching the quality range. Each probe encodes then decodes a
 * candidate and scores it against the source pixels. Returns the best passing
 * result (or the highest-quality probe if none clears the bar).
 */
async function autoEncode(
  source: ImageData,
  opts: EncodeOptions & { format: LossyFormat },
): Promise<{ blob: Blob; quality: number }> {
  const rawTarget = opts.auto!.targetSsim
  const target = Number.isFinite(rawTarget)
    ? Math.min(1, Math.max(0, rawTarget))
    : 0.97
  let lo = AUTO_MIN_Q
  let hi = AUTO_MAX_Q
  let best: { blob: Blob; quality: number } | null = null
  let fallback: { blob: Blob; quality: number } | null = null
  const tried = new Set<number>()

  for (let i = 0; i < AUTO_ITERATIONS; i++) {
    const quality = (lo + hi) / 2
    // Codecs quantize quality to 0..100 integers; skip duplicate probes.
    const rounded = Math.round(quality * 100)
    if (tried.has(rounded)) break
    tried.add(rounded)

    const blob = await encodeWithCodec(source, { ...opts, quality })
    const score = ssim(source, await decodeBlob(blob, opts.format))
    fallback = { blob, quality }

    if (score >= target) {
      best = { blob, quality } // good enough — try to go smaller
      hi = quality
    } else {
      lo = quality // too degraded — need more quality
    }
  }

  // `fallback` is always set (loop runs ≥1×); prefer the best passing probe.
  return best ?? fallback!
}

async function encodeDataWithWasm(
  data: ImageData,
  opts: EncodeOptions,
): Promise<{ blob: Blob; quality: number }> {
  const meta = formatMeta(opts.format)
  // Auto mode only applies to lossy encodes (lossless has fixed output).
  if (
    opts.auto &&
    meta.lossy &&
    !opts.lossless &&
    opts.format !== 'image/png'
  ) {
    return await autoEncode(data, { ...opts, format: opts.format })
  }
  const quality = clampUnitQuality(opts.quality)
  return { blob: await encodeWithCodec(data, { ...opts, quality }), quality }
}

/**
 * Encode raw `ImageData` directly via WASM without an extra canvas round-trip.
 * Only constructs a temporary canvas if WASM encoding fails and native
 * `canvasToBlob` fallback is needed.
 */
export async function encodeImageData(
  data: ImageData,
  opts: EncodeOptions,
): Promise<{ blob: Blob; quality: number }> {
  try {
    return await encodeDataWithWasm(data, opts)
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn(`[encode] ${opts.format} codec failed, using canvas:`, err)
    }
    const quality = clampUnitQuality(opts.quality)
    const canvas = imageDataToCanvas(data)
    try {
      const blob = await canvasToBlob(canvas, opts.format, quality)
      return { blob, quality }
    } finally {
      releaseCanvas(canvas)
    }
  }
}

/**
 * Encode a canvas to a Blob using the WASM codec for its format, falling back to
 * the native `canvasToBlob` encoder if the codec can't be loaded/run. Returns
 * the actual quality used (which differs from `opts.quality` in auto mode).
 * Reading `ImageData` back from the canvas is what the WASM codecs consume.
 */
export async function encodeCanvas(
  canvas: AnyCanvas,
  opts: EncodeOptions,
): Promise<{ blob: Blob; quality: number }> {
  try {
    return await encodeDataWithWasm(getImageData(canvas), opts)
  } catch (err) {
    // WASM unavailable or codec threw — degrade to the browser encoder so the
    // pipeline still produces a file. Native path ignores effort/lossless.
    if (import.meta.env.DEV) {
      console.warn(`[encode] ${opts.format} codec failed, using canvas:`, err)
    }
    const quality = clampUnitQuality(opts.quality)
    const blob = await canvasToBlob(canvas, opts.format, quality)
    return { blob, quality }
  }
}

/**
 * Whether the WASM encode path is usable at all. WebAssembly is required; when
 * absent we fall back to native canvas encoding (which can't do AVIF/JXL).
 */
export function supportsWasmEncode(): boolean {
  return typeof WebAssembly !== 'undefined'
}
