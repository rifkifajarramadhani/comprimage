import { describe, expect, it } from 'vitest'
import { pngLevel } from './encode.ts'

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
