import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import resize from '@jsquash/resize'
import {
  drawToCanvas,
  getImageData,
  imageDataToCanvas,
  releaseCanvas,
} from './canvas.ts'
import {
  hqxFactor,
  isUpscale,
  premultiplyAlpha,
  unpremultiplyAlpha,
  upscaleToCanvas,
  upscaleToImageData,
} from './upscale.ts'

vi.mock('@jsquash/resize', () => ({ default: vi.fn() }))
vi.mock('./canvas.ts', () => ({
  drawToCanvas: vi.fn(),
  getImageData: vi.fn(),
  imageDataToCanvas: vi.fn(),
  releaseCanvas: vi.fn(),
}))

const size = (width: number, height: number) => ({ width, height })
const pixels = (width: number, height: number) =>
  ({
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  }) as ImageData

describe('isUpscale', () => {
  it('is true when either axis grows', () => {
    expect(isUpscale(size(10, 10), size(20, 20))).toBe(true)
    expect(isUpscale(size(10, 10), size(5, 11))).toBe(true)
  })
  it('is false for the same or a smaller size', () => {
    expect(isUpscale(size(10, 10), size(10, 10))).toBe(false)
    expect(isUpscale(size(10, 10), size(5, 10))).toBe(false)
  })
})

describe('hqxFactor', () => {
  it.each([
    [2, 2],
    [2.1, 3],
    [4, 4],
    [10, 4],
  ])('covers a %sx enlargement with factor %s', (ratio, factor) => {
    expect(hqxFactor(size(100, 100), size(100 * ratio, 100 * ratio))).toBe(
      factor,
    )
  })
  it('follows the larger axis', () => {
    expect(hqxFactor(size(100, 100), size(150, 300))).toBe(3)
  })
  it('drops until the enlarged copy fits the pixel limit', () => {
    // 5 MP: 3x is 45 MP, 2x is 20 MP.
    expect(hqxFactor(size(2500, 2000), size(5500, 4400))).toBe(2)
    expect(hqxFactor(size(5000, 4000), size(5500, 4400))).toBe(1)
  })
})

describe('alpha weighting', () => {
  it('recovers the edge colour hqx blends with transparency', () => {
    // Half red, half transparent black, as hqx averages them.
    const edge = { data: new Uint8ClampedArray([127, 0, 0, 127]) }
    unpremultiplyAlpha(edge)
    expect([...edge.data]).toEqual([255, 0, 0, 127])
  })
  it('leaves opaque pixels alone and clears hidden colour', () => {
    const image = {
      data: new Uint8ClampedArray([10, 20, 30, 255, 90, 90, 90, 0]),
    }
    premultiplyAlpha(image)
    expect([...image.data]).toEqual([10, 20, 30, 255, 0, 0, 0, 0])
    unpremultiplyAlpha(image)
    expect([...image.data]).toEqual([10, 20, 30, 255, 0, 0, 0, 0])
  })
})

describe('upscaleToCanvas', () => {
  const bitmap = size(4, 4) as ImageBitmap
  const output = { kind: 'resampled' }
  const fallback = { kind: 'canvas' }

  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(getImageData).mockReturnValue(pixels(4, 4))
    vi.mocked(imageDataToCanvas).mockReturnValue(output as never)
    vi.mocked(drawToCanvas).mockReturnValue(fallback as never)
    vi.mocked(resize).mockImplementation(async (_, { width, height }) =>
      pixels(width, height),
    )
  })
  afterEach(() => vi.restoreAllMocks())

  const calls = () =>
    vi
      .mocked(resize)
      .mock.calls.map(([, o]) => [o.method, o.width, o.height, o.linearRGB])

  it('enlarges photos with Lanczos3 by default', async () => {
    expect(await upscaleToCanvas(bitmap, size(10, 10))).toBe(output)
    expect(calls()).toEqual([['lanczos3', 10, 10, false]])
  })
  it('enlarges pixel art with hqx alone at a whole-number factor', async () => {
    await upscaleToCanvas(bitmap, size(8, 8), 'pixel-art')
    expect(calls()).toEqual([['hqx', 8, 8, false]])
  })
  it('resamples pixel art to the exact size after hqx', async () => {
    await upscaleToCanvas(bitmap, size(10, 10), 'pixel-art')
    expect(calls()).toEqual([
      ['hqx', 12, 12, false],
      ['catrom', 10, 10, false],
    ])
  })
  it('falls back to the browser when the resampler fails', async () => {
    vi.mocked(resize).mockRejectedValue(new Error('no wasm'))
    expect(await upscaleToCanvas(bitmap, size(8, 8))).toBe(fallback)
    expect(drawToCanvas).toHaveBeenLastCalledWith(bitmap, size(8, 8))
  })
  it('rejects a target over the pixel limit before allocating', async () => {
    await expect(upscaleToCanvas(bitmap, size(6000, 6000))).rejects.toThrow(
      '25 MP',
    )
    expect(drawToCanvas).not.toHaveBeenCalled()
  })

  it('releases the temporary source canvas and returns raw ImageData directly', async () => {
    const resampled = await upscaleToImageData(bitmap, size(8, 8))
    expect(resampled).toMatchObject({ width: 8, height: 8 })
    expect(releaseCanvas).toHaveBeenCalledOnce()
    expect(imageDataToCanvas).not.toHaveBeenCalled()
  })
})
