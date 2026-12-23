import type {
  EncodeOptions,
  OutputFormat,
  ResizeOptions,
} from '#/types/image.ts'
import { decode, drawToCanvas, releaseCanvas } from './canvas.ts'
import { encodeCanvas, encodeImageData } from './encode.ts'
import { computeDimensions } from './resize.ts'
import { isUpscale, upscaleToImageData } from './upscale.ts'
import { assertImageDimensions } from './image-limits.ts'

export interface ProcessOptions {
  /** Omit to keep the source dimensions (compress/convert only). */
  resize?: ResizeOptions
  encode: EncodeOptions
}

/** The pipeline input, decoupled from `SourceImage` so it can cross a worker boundary. */
export interface ProcessInput {
  file: File
  width: number
  height: number
}

/** The pipeline output without an object URL — the URL is minted by the caller. */
export interface ProcessedBlob {
  blob: Blob
  width: number
  height: number
  format: OutputFormat
  /** Quality (0–1) actually used — set by auto mode so the UI can show it. */
  chosenQuality?: number
}

/**
 * The full client-side pipeline: decode → (resize) → encode → Blob.
 * Returns a raw Blob (no object URL) so it can run inside a Web Worker — blob
 * URLs minted in a worker are not reliably usable from the main document, so
 * the caller mints the URL on the main thread.
 */
export async function processToBlob(
  input: ProcessInput,
  options: ProcessOptions,
): Promise<ProcessedBlob> {
  assertImageDimensions(input.width, input.height)
  const bitmap = await decode(input.file)
  try {
    assertImageDimensions(bitmap.width, bitmap.height)
    const target = options.resize
      ? computeDimensions(
          { width: input.width, height: input.height },
          options.resize,
        )
      : { width: input.width, height: input.height }
    // Name the result: the source itself may be well within the limit.
    assertImageDimensions(target.width, target.height, 'Resized image')

    let encoded: { blob: Blob; quality: number }
    if (isUpscale(bitmap, target)) {
      const upscaled = await upscaleToImageData(
        bitmap,
        target,
        options.resize?.upscaleStyle,
      )
      if (upscaled) {
        // Feed upscaled pixels directly to WASM codecs without a canvas round-trip.
        encoded = await encodeImageData(upscaled, options.encode)
      } else {
        const canvas = drawToCanvas(bitmap, target)
        try {
          encoded = await encodeCanvas(canvas, options.encode)
        } finally {
          releaseCanvas(canvas)
        }
      }
    } else {
      const canvas = drawToCanvas(bitmap, target)
      try {
        encoded = await encodeCanvas(canvas, options.encode)
      } finally {
        releaseCanvas(canvas)
      }
    }

    return {
      blob: encoded.blob,
      width: target.width,
      height: target.height,
      format: options.encode.format,
      chosenQuality: options.encode.auto ? encoded.quality : undefined,
    }
  } finally {
    bitmap.close()
  }
}
