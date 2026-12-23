import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import optimise from '@jsquash/oxipng/optimise'
import { encodeCanvas, encodeImageData, pngLevel } from './encode.ts'
import type { AnyCanvas } from './canvas.ts'

vi.mock('@jsquash/oxipng/optimise', () => ({ default: vi.fn() }))

describe('pngLevel', () => {
  it.each([
    [1_000_000, 4],
    [4_000_000, 4],
    [4_000_001, 2],
    [10_000_000, 2],
    [10_000_001, 1],
  ])('defaults to a lower level as images grow: %s px', (pixels, level) => {
    expect(pngLevel(undefined, pixels)).toBe(level)
  })
  it('follows an effort the user chose at any size', () => {
    expect(pngLevel(0.6, 17_000_000)).toBe(4)
    expect(pngLevel(1, 17_000_000)).toBe(6)
    expect(pngLevel(0, 1_000_000)).toBe(1)
  })
})

describe('encodeImageData and encodeCanvas', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('passes raw ImageData directly to OxiPNG without intermediate PNG encoding', async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71]).buffer
    vi.mocked(optimise).mockResolvedValueOnce(pngBytes)
    const pixels = {
      width: 10,
      height: 10,
      data: new Uint8ClampedArray(400),
    } as ImageData

    const result = await encodeImageData(pixels, {
      format: 'image/png',
      quality: 0.8,
    })

    expect(optimise).toHaveBeenCalledWith(pixels, { level: 4 })
    expect(result.blob.type).toBe('image/png')
    expect(result.blob.size).toBe(4)
  })

  it('clamps out-of-range quality when falling back to canvas encoding', async () => {
    const convertToBlob = vi
      .fn()
      .mockResolvedValue(new Blob(['ok'], { type: 'image/webp' }))
    const canvas = {
      width: 4,
      height: 4,
      getContext: () => {
        throw new Error('no 2d')
      },
      convertToBlob,
    } as unknown as AnyCanvas

    const result = await encodeCanvas(canvas, {
      format: 'image/webp',
      quality: 5,
    })

    expect(convertToBlob).toHaveBeenCalledWith({
      type: 'image/webp',
      quality: 1,
    })
    expect(result.quality).toBe(1)
  })
})
