import { formatBytes } from '#/lib/format.ts'

/** Two rows of 33 on wide screens, four rows of 17 on phones. */
export const MAX_BLOCKS = 66

const KB = 1024
const UNITS = [1, KB, KB * KB, KB * KB * KB].flatMap((scale) =>
  [1, 2, 5, 10, 20, 50, 100, 200, 500].map((step) => step * scale),
)

export interface SizeBlocks {
  /** Bytes one block stands for. */
  unit: number
  /** Blocks present in both files. */
  kept: number
  /** Blocks removed from the original, or added to it when `grew`. */
  changed: number
  grew: boolean
}

/**
 * Turn two file sizes into countable blocks. The unit is the smallest round
 * number that lets the larger file fit in MAX_BLOCKS.
 */
export function sizeBlocks(original: number, output: number): SizeBlocks {
  const larger = Math.max(original, output, 1)
  const unit =
    UNITS.find((candidate) => larger / candidate <= MAX_BLOCKS) ??
    larger / MAX_BLOCKS
  const total = Math.max(1, Math.round(larger / unit))
  const kept = Math.min(
    total,
    Math.max(1, Math.round(Math.min(original, output) / unit)),
  )
  return { unit, kept, changed: total - kept, grew: output > original }
}

/** Byte size without a trailing ".0": "20 KB", "1.3 MB". */
export function shortBytes(bytes: number): string {
  return formatBytes(bytes).replace('.0 ', ' ')
}
