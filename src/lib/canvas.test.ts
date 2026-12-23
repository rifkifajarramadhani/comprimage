import { describe, expect, it } from 'vitest'
import type { AnyCanvas } from './canvas.ts'
import { canvasToBlob, drawToCanvas, releaseCanvas } from './canvas.ts'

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

it('releases intermediate canvases during progressive downscaling', () => {
  const created: Array<{ width: number; height: number }> = []
  const OriginalOffscreen = globalThis.OffscreenCanvas
  globalThis.OffscreenCanvas = class {
    width: number
    height: number
    constructor(width: number, height: number) {
      this.width = width
      this.height = height
      created.push(this)
    }
    getContext() {
      return {
        imageSmoothingEnabled: false,
        imageSmoothingQuality: 'low',
        drawImage: () => {},
      }
    }
  } as unknown as typeof OffscreenCanvas

  try {
    const finalCanvas = drawToCanvas(
      { width: 4000, height: 3000 } as ImageBitmap,
      { width: 400, height: 300 },
    )
    expect(created.length).toBe(4)
    for (const intermediate of created.slice(0, -1)) {
      expect(intermediate.width).toBe(0)
      expect(intermediate.height).toBe(0)
    }
    expect(finalCanvas.width).toBe(400)
    expect(finalCanvas.height).toBe(300)
    releaseCanvas(finalCanvas)
    expect(finalCanvas.width).toBe(0)
    expect(finalCanvas.height).toBe(0)
  } finally {
    globalThis.OffscreenCanvas = OriginalOffscreen
  }
})
