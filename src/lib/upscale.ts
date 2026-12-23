import type { UpscaleStyle } from '#/types/image.ts'
import type { AnyCanvas } from './canvas.ts'
import {
  drawToCanvas,
  getImageData,
  imageDataToCanvas,
  releaseCanvas,
} from './canvas.ts'
import { assertImageDimensions, MAX_IMAGE_PIXELS } from './image-limits.ts'
import type { Dimensions } from './resize.ts'

/** The hqx algorithm only exists for whole-number factors up to this one. */
const MAX_HQX_FACTOR = 4

/** Whether reaching the target means enlarging the source on either axis. */
export function isUpscale(source: Dimensions, target: Dimensions): boolean {
  return target.width > source.width || target.height > source.height
}

/**
 * The whole-number factor to run hqx at before resampling to the exact target.
 * It covers the larger axis, but drops while the enlarged copy would exceed the
 * pixel limit: a slight upscale of a 25 MP image would otherwise allocate a
 * 100 MP buffer. A factor of 1 means hqx does not apply.
 */
export function hqxFactor(source: Dimensions, target: Dimensions): number {
  const ratio = Math.max(
    target.width / source.width,
    target.height / source.height,
  )
  let factor = Math.min(MAX_HQX_FACTOR, Math.max(1, Math.ceil(ratio)))
  const pixels = source.width * source.height
  while (factor > 1 && pixels * factor * factor > MAX_IMAGE_PIXELS) factor--
  return factor
}

/** Scale colour by alpha, in place. */
export function premultiplyAlpha({ data }: Pick<ImageData, 'data'>): void {
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]
    if (alpha === 255) continue
    if (alpha === 0) {
      data[i] = 0
      data[i + 1] = 0
      data[i + 2] = 0
      continue
    }
    const scale = alpha / 255
    data[i] = data[i] * scale
    data[i + 1] = data[i + 1] * scale
    data[i + 2] = data[i + 2] * scale
  }
}

/** Undo {@link premultiplyAlpha}, in place. */
export function unpremultiplyAlpha({ data }: Pick<ImageData, 'data'>): void {
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]
    if (alpha === 255 || alpha === 0) continue
    const inv = 255 / alpha
    data[i] = data[i] * inv
    data[i + 1] = data[i + 1] * inv
    data[i + 2] = data[i + 2] * inv
  }
}

async function upscalePixels(
  source: ImageData,
  target: Dimensions,
  style: UpscaleStyle,
): Promise<ImageData> {
  const { default: resize } = await import('@jsquash/resize')
  // Interpolating in linear light darkens halos around hard edges when
  // enlarging, and is several times slower.
  const linearRGB = false
  const { width, height } = target
  const factor = style === 'pixel-art' ? hqxFactor(source, target) : 1
  if (factor === 1) {
    return resize(source, { width, height, method: 'lanczos3', linearRGB })
  }

  // hqx blends colour channels without weighting them by alpha, which leaves a
  // dark fringe where a sprite meets transparency unless they are premultiplied.
  premultiplyAlpha(source)
  const enlarged = await resize(source, {
    width: source.width * factor,
    height: source.height * factor,
    method: 'hqx',
    linearRGB,
  })
  unpremultiplyAlpha(enlarged)
  if (enlarged.width === width && enlarged.height === height) return enlarged
  return resize(enlarged, { width, height, method: 'catrom', linearRGB })
}

/**
 * Enlarge a bitmap directly to `ImageData` using the WASM resampler so callers
 * feeding WASM codecs avoid an extra canvas allocation and pixel readback.
 * Returns `null` when the WASM resampler fails so callers can fall back to the
 * browser's canvas smoothing.
 */
export async function upscaleToImageData(
  bitmap: ImageBitmap,
  target: Dimensions,
  style: UpscaleStyle = 'photo',
): Promise<ImageData | null> {
  assertImageDimensions(target.width, target.height)
  try {
    const sourceCanvas = drawToCanvas(bitmap, {
      width: bitmap.width,
      height: bitmap.height,
    })
    let source: ImageData
    try {
      source = getImageData(sourceCanvas)
    } finally {
      releaseCanvas(sourceCanvas)
    }
    return await upscalePixels(source, target, style)
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('[upscale] resampler failed, using canvas:', err)
    }
    return null
  }
}

/**
 * Enlarge a bitmap into a canvas of the target size: Lanczos3 for photos, hqx
 * for pixel art. If the WASM resampler cannot load or run, the browser's own
 * smoothing still produces a result, matching the codec fallback in encode.ts.
 */
export async function upscaleToCanvas(
  bitmap: ImageBitmap,
  target: Dimensions,
  style: UpscaleStyle = 'photo',
): Promise<AnyCanvas> {
  const upscaled = await upscaleToImageData(bitmap, target, style)
  return upscaled ? imageDataToCanvas(upscaled) : drawToCanvas(bitmap, target)
}
