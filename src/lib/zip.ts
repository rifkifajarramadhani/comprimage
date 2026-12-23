import { zip } from 'fflate'
import { sanitizeFilename } from './convert.ts'

export interface ZipEntry {
  name: string
  blob: Blob
}

function uniqueEntryName(rawName: string, seen: Set<string>): string {
  const safe = sanitizeFilename(rawName, 'image')
  if (!seen.has(safe.toLowerCase())) {
    seen.add(safe.toLowerCase())
    return safe
  }
  const dot = safe.lastIndexOf('.')
  const stem = dot > 0 ? safe.slice(0, dot) : safe
  const ext = dot > 0 ? safe.slice(dot) : ''
  for (let counter = 2; ; counter++) {
    const candidate = `${stem} (${counter})${ext}`
    if (!seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase())
      return candidate
    }
  }
}

/**
 * Bundle blobs into a single ZIP Blob (client-side, via fflate).
 * Images are already compressed, so entries are stored (level 0) for speed.
 * Entry names are sanitized to safe flat basenames and deduplicated so archive
 * extraction cannot traverse directories or silently overwrite colliding files.
 */
export async function zipBlobs(entries: Array<ZipEntry>): Promise<Blob> {
  const buffers = await Promise.all(
    entries.map((entry) => entry.blob.arrayBuffer()),
  )
  const files: Record<string, [Uint8Array, { level: 0 }]> = Object.create(null)
  const seen = new Set<string>()
  for (let i = 0; i < entries.length; i++) {
    const name = uniqueEntryName(entries[i].name, seen)
    files[name] = [new Uint8Array(buffers[i]), { level: 0 }]
  }

  return new Promise<Blob>((resolve, reject) => {
    zip(files, (err, data) => {
      if (err) reject(err)
      else resolve(new Blob([data], { type: 'application/zip' }))
    })
  })
}
