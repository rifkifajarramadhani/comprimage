/**
 * Structural Similarity (SSIM) — a perceptual image-quality metric that tracks
 * how a lossy encode looks to a human far better than raw byte error (PSNR).
 * Returns a score in roughly [0, 1]: 1.0 means identical, ~0.98+ is visually
 * lossless, and lower values mean more visible degradation.
 *
 * This drives the "target quality" auto mode: we encode candidates and keep the
 * smallest file whose SSIM still clears the user's target (see lib/encode.ts).
 *
 * Implementation: mean SSIM over non-overlapping 8×8 luma blocks with the
 * standard constants. Pure and dependency-free so it can be unit-tested.
 */

// Rec. 601 luma weights — matches how the eye weighs R/G/B brightness.
const LUMA_R = 0.299
const LUMA_G = 0.587
const LUMA_B = 0.114

// Stabilising constants from the SSIM paper for an 8-bit (L=255) dynamic range.
const C1 = (0.01 * 255) ** 2
const C2 = (0.03 * 255) ** 2
const WIN = 8

function blockSsim(
  aData: Uint8ClampedArray,
  bData: Uint8ClampedArray,
  rowStride: number,
  x0: number,
  y0: number,
  blockWidth: number,
  blockHeight: number,
): number {
  let sumA = 0
  let sumB = 0
  let sumAA = 0
  let sumBB = 0
  let sumAB = 0
  const xOffset = x0 * 4

  for (let j = 0; j < blockHeight; j++) {
    let idx = (y0 + j) * rowStride + xOffset
    for (let i = 0; i < blockWidth; i++, idx += 4) {
      const va =
        LUMA_R * aData[idx] + LUMA_G * aData[idx + 1] + LUMA_B * aData[idx + 2]
      const vb =
        LUMA_R * bData[idx] + LUMA_G * bData[idx + 1] + LUMA_B * bData[idx + 2]
      sumA += va
      sumB += vb
      sumAA += va * va
      sumBB += vb * vb
      sumAB += va * vb
    }
  }

  const n = blockWidth * blockHeight
  const muA = sumA / n
  const muB = sumB / n
  const varA = Math.max(0, sumAA / n - muA * muA)
  const varB = Math.max(0, sumBB / n - muB * muB)
  const covAB = sumAB / n - muA * muB

  const num = (2 * muA * muB + C1) * (2 * covAB + C2)
  const den = (muA * muA + muB * muB + C1) * (varA + varB + C2)
  return num / den
}

/**
 * Mean SSIM between two equally-sized images. Throws if the dimensions differ —
 * callers compare a source against its own re-encode, so sizes always match.
 *
 * Computes luma inline per 8×8 block directly from RGBA buffers so memory stays
 * O(1) instead of allocating multi-hundred-megabyte intermediate luma planes.
 */
export function ssim(a: ImageData, b: ImageData): number {
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error('SSIM requires images of identical dimensions.')
  }
  const { width, height } = a
  if (width === 0 || height === 0) return 1

  const rowStride = width * 4
  if (width < WIN || height < WIN) {
    return blockSsim(a.data, b.data, rowStride, 0, 0, width, height)
  }

  let total = 0
  let blocks = 0
  for (let y = 0; y + WIN <= height; y += WIN) {
    for (let x = 0; x + WIN <= width; x += WIN) {
      total += blockSsim(a.data, b.data, rowStride, x, y, WIN, WIN)
      blocks++
    }
  }

  return total / blocks
}
