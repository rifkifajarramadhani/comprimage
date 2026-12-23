import { unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { sanitizeFilename, withExtension } from './convert.ts'
import { zipBlobs } from './zip.ts'

describe('sanitizeFilename and withExtension', () => {
  it('preserves ordinary filenames while replacing the extension', () => {
    expect(withExtension('vacation photo (1).PNG', 'image/webp')).toBe(
      'vacation photo (1).webp',
    )
    expect(sanitizeFilename('report.final.jpg')).toBe('report.final.jpg')
  })

  it('strips POSIX and Windows path traversal segments', () => {
    expect(withExtension('../../etc/passwd.png', 'image/webp')).toBe(
      'passwd.webp',
    )
    expect(withExtension('..\\..\\Startup\\payload.jpg', 'image/jpeg')).toBe(
      'payload.jpg',
    )
    expect(sanitizeFilename('../../../')).toBe('image')
    expect(sanitizeFilename('..')).toBe('image')
  })

  it('removes control characters, bidi overrides, and unsafe filesystem characters', () => {
    expect(withExtension('invoice\u202Egpj.exe\x00.png', 'image/webp')).toBe(
      'invoicegpj.exe.webp',
    )
    expect(withExtension('a:b*c?d<e>f|g.png', 'image/png')).toBe(
      'a-b-c-d-e-f-g.png',
    )
    expect(withExtension('.hidden-file.jpg', 'image/webp')).toBe(
      'hidden-file.webp',
    )
  })

  it('guards against Windows reserved device names and excessive lengths', () => {
    expect(withExtension('CON.png', 'image/webp')).toBe('_CON.webp')
    expect(withExtension('nul.jpg', 'image/png')).toBe('_nul.png')
    const longName = `${'a'.repeat(300)}.png`
    expect(withExtension(longName, 'image/webp').length).toBeLessThanOrEqual(
      200,
    )
  })
})

describe('zipBlobs', () => {
  it('flattens traversal entry names so archives never contain directory escapes', async () => {
    const archive = await zipBlobs([
      {
        name: '../../evil/escape.webp',
        blob: new Blob(['one'], { type: 'image/webp' }),
      },
      {
        name: '..\\..\\Windows\\win.webp',
        blob: new Blob(['two'], { type: 'image/webp' }),
      },
    ])
    const entries = unzipSync(new Uint8Array(await archive.arrayBuffer()))
    const names = Object.keys(entries).sort()
    expect(names).toEqual(['escape.webp', 'win.webp'])
    for (const name of names) {
      expect(name).not.toContain('/')
      expect(name).not.toContain('\\')
      expect(name).not.toContain('..')
    }
  })

  it('handles prototype property names safely without polluting Object.prototype', async () => {
    const archive = await zipBlobs([
      {
        name: '__proto__',
        blob: new Blob(['proto-data'], { type: 'application/octet-stream' }),
      },
      {
        name: 'constructor',
        blob: new Blob(['ctor-data'], { type: 'application/octet-stream' }),
      },
    ])
    const entries = unzipSync(new Uint8Array(await archive.arrayBuffer()))
    expect(Object.prototype).not.toHaveProperty('proto-data')
    expect(Object.keys(entries).sort()).toEqual(['__proto__', 'constructor'])
  })

  it('deduplicates exact and case-insensitive filename collisions without losing files', async () => {
    const archive = await zipBlobs([
      { name: 'photo.webp', blob: new Blob(['first']) },
      { name: 'photo.webp', blob: new Blob(['second']) },
      { name: 'PHOTO.webp', blob: new Blob(['third']) },
    ])
    const entries = unzipSync(new Uint8Array(await archive.arrayBuffer()))
    expect(Object.keys(entries).sort()).toEqual([
      'PHOTO (3).webp',
      'photo (2).webp',
      'photo.webp',
    ])
    expect(new TextDecoder().decode(entries['photo.webp'])).toBe('first')
    expect(new TextDecoder().decode(entries['photo (2).webp'])).toBe('second')
    expect(new TextDecoder().decode(entries['PHOTO (3).webp'])).toBe('third')
  })
})
