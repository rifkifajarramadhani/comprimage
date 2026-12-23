import { describe, expect, it } from 'vitest'
import type { AnyCanvas } from './canvas.ts'
import { canvasToBlob } from './canvas.ts'

const png = new Blob(['png'], { type: 'image/png' })

// Stand-ins for both canvas kinds in a browser that can only encode PNG.
const canvases = {
  OffscreenCanvas: { convertToBlob: async () => png },
  HTMLCanvasElement: {
    toBlob: (callback: BlobCallback) => callback(png),
  },
}

describe.each(Object.entries(canvases))('canvasToBlob with %s', (_, stub) => {
  const canvas = stub as unknown as AnyCanvas

  it('rejects a PNG returned in place of an unsupported format', async () => {
    await expect(canvasToBlob(canvas, 'image/avif', 0.8)).rejects.toThrow(
      'The AVIF encoder could not load',
    )
  })

  it('returns the blob when the format matches', async () => {
    await expect(canvasToBlob(canvas, 'image/png', 0.8)).resolves.toBe(png)
  })
})

it('rejects when the browser produces nothing', async () => {
  const canvas = {
    toBlob: (callback: BlobCallback) => callback(null),
  } as unknown as AnyCanvas
  await expect(canvasToBlob(canvas, 'image/webp', 0.8)).rejects.toThrow(
    'Failed to encode image as WebP.',
  )
})
