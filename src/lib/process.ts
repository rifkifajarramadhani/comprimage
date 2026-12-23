import type {
  EncodeOptions,
  OutputFormat,
  ProcessResult,
  ResizeOptions,
  SourceImage,
} from '#/types/image.ts'
import { decode, drawToCanvas } from './canvas.ts'
import { encodeCanvas } from './encode.ts'
import { computeDimensions } from './resize.ts'
import { isUpscale, upscaleToCanvas } from './upscale.ts'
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

    const canvas = isUpscale(bitmap, target)
      ? await upscaleToCanvas(bitmap, target, options.resize?.upscaleStyle)
      : drawToCanvas(bitmap, target)
    const { blob, quality } = await encodeCanvas(canvas, options.encode)

    return {
      blob,
      width: target.width,
      height: target.height,
      format: options.encode.format,
      chosenQuality: options.encode.auto ? quality : undefined,
    }
  } finally {
    bitmap.close()
  }
}

/**
 * Main-thread convenience wrapper around {@link processToBlob} that mints the
 * result object URL. Used as the fallback when a Web Worker is unavailable.
 */
export async function processImage(
  source: SourceImage,
  options: ProcessOptions,
): Promise<ProcessResult> {
  const { blob, width, height, format, chosenQuality } = await processToBlob(
    { file: source.file, width: source.width, height: source.height },
    options,
  )
  return {
    blob,
    url: URL.createObjectURL(blob),
    width,
    height,
    size: blob.size,
    format,
    chosenQuality,
  }
}
