import type { OutputFormat } from '#/types/image.ts'
import type { Dimensions } from './resize.ts'
import { formatMeta } from './convert.ts'
import { resizeSteps } from './resize.ts'
import { assertImageDimensions } from './image-limits.ts'

/** Decode a File/Blob into an ImageBitmap (fast, off-main-thread capable). */
export async function decode(source: Blob): Promise<ImageBitmap> {
  return createImageBitmap(source)
}

export type AnyCanvas = OffscreenCanvas | HTMLCanvasElement
type AnyCanvasContext =
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D

function createCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function get2dContext(
  canvas: AnyCanvas,
  willReadFrequently = false,
): AnyCanvasContext {
  const ctx = canvas.getContext(
    '2d',
    willReadFrequently ? { willReadFrequently: true } : undefined,
  ) as AnyCanvasContext | null
  if (!ctx) throw new Error('Could not get a 2D canvas context.')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  return ctx
}

/** Release a canvas's pixel backing store immediately instead of waiting for GC. */
export function releaseCanvas(canvas: AnyCanvas): void {
  canvas.width = 0
  canvas.height = 0
}

/**
 * Draw a bitmap into a canvas of the given target size.
 *
 * Large downscales are done **progressively** (see {@link resizeSteps}): each
 * intermediate never shrinks past 50%, which keeps the browser's high-quality
 * smoothing effective and avoids the aliasing/moiré a single big `drawImage`
 * produces. Small downscales are a single direct draw. So are upscales, which
 * only come here when the resampler in upscale.ts is unavailable.
 */
export function drawToCanvas(
  bitmap: ImageBitmap,
  target: Dimensions,
): AnyCanvas {
  assertImageDimensions(target.width, target.height)
  assertImageDimensions(bitmap.width, bitmap.height)
  const steps = resizeSteps(
    { width: bitmap.width, height: bitmap.height },
    target,
  )

  // Draw through each step (a single entry for upscales/small downscales),
  // feeding each canvas as the source for the next halving pass and releasing
  // completed intermediates immediately to keep peak GPU/RAM usage bounded.
  let src: CanvasImageSource = bitmap
  let prevCanvas: AnyCanvas | null = null
  let canvas!: AnyCanvas
  for (let i = 0; i < steps.length; i++) {
    const { width, height } = steps[i]
    const isFinal = i === steps.length - 1
    canvas = createCanvas(width, height)
    get2dContext(canvas, isFinal).drawImage(src, 0, 0, width, height)
    if (prevCanvas) releaseCanvas(prevCanvas)
    prevCanvas = canvas
    src = canvas
  }
  return canvas
}

/** Put raw pixels on a canvas of the same size. */
export function imageDataToCanvas(data: ImageData): AnyCanvas {
  const canvas = createCanvas(data.width, data.height)
  get2dContext(canvas).putImageData(data, 0, 0)
  return canvas
}

/** Read the full-canvas pixel buffer — the input format the WASM codecs want. */
export function getImageData(canvas: AnyCanvas): ImageData {
  return get2dContext(canvas, true).getImageData(
    0,
    0,
    canvas.width,
    canvas.height,
  )
}

/**
 * Encode a canvas to a Blob of the requested format/quality. Browsers return a
 * PNG for formats they cannot encode, so a mismatched type is an error here:
 * otherwise that PNG would be saved under the wrong extension.
 */
export async function canvasToBlob(
  canvas: AnyCanvas,
  format: OutputFormat,
  quality: number,
): Promise<Blob> {
  // PNG is lossless; quality is ignored by the platform for it.
  const q = format === 'image/png' ? undefined : quality

  const blob =
    'convertToBlob' in canvas
      ? await canvas.convertToBlob({ type: format, quality: q })
      : await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, format, q)
        })
  const { label } = formatMeta(format)
  if (!blob) throw new Error(`Failed to encode image as ${label}.`)
  if (blob.type !== format) {
    throw new Error(
      `The ${label} encoder could not load. Reload the page or choose another format.`,
    )
  }
  return blob
}
