const BYTE_UNITS = ['B', 'KB', 'MB', 'GB'] as const

/** Human-readable byte size, e.g. 1536 -> "1.5 KB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const i = Math.max(
    0,
    Math.min(
      BYTE_UNITS.length - 1,
      Math.floor(Math.log(bytes) / Math.log(1024)),
    ),
  )
  const value = bytes / 1024 ** i
  return `${value.toFixed(i === 0 ? 0 : 1)} ${BYTE_UNITS[i]}`
}
