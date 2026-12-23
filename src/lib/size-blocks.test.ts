import { describe, expect, it } from 'vitest'
import {
  changeLabel,
  MAX_BLOCKS,
  percentLabel,
  shortBytes,
  sizeBlocks,
} from './size-blocks.ts'

const KB = 1024

describe('sizeBlocks', () => {
  it('counts a typical saving in round units', () => {
    expect(sizeBlocks(1291 * KB, 240 * KB)).toEqual({
      unit: 20 * KB,
      kept: 12,
      changed: 53,
      grew: false,
    })
  })

  it('counts growth as added blocks', () => {
    expect(sizeBlocks(100 * KB, 150 * KB)).toEqual({
      unit: 5 * KB,
      kept: 20,
      changed: 10,
      grew: true,
    })
  })

  it('reports no change for equal sizes', () => {
    expect(sizeBlocks(80 * KB, 80 * KB)).toMatchObject({
      changed: 0,
      grew: false,
    })
  })

  it('always keeps at least one block, however large the saving', () => {
    expect(sizeBlocks(50 * KB * KB, 900).kept).toBe(1)
  })

  it('stays within the grid across the supported range', () => {
    for (let size = 1; size < 6e9; size = Math.ceil(size * 1.37)) {
      const { kept, changed } = sizeBlocks(size, size / 3)
      expect(kept + changed).toBeLessThanOrEqual(MAX_BLOCKS)
      expect(kept).toBeGreaterThan(0)
    }
  })
})

it('drops a trailing zero from sizes', () => {
  expect(shortBytes(20 * KB)).toBe('20 KB')
  expect(shortBytes(1291 * KB)).toBe('1.3 MB')
})

describe('percentLabel', () => {
  it('never hides a real difference or claims a full saving', () => {
    expect(percentLabel(0)).toBe('0%')
    expect(percentLabel(0.2)).toBe('<1%')
    expect(percentLabel(99.7)).toBe('>99%')
    expect(percentLabel(-224.4)).toBe('224%')
  })
})

describe('changeLabel', () => {
  it('says which way the size went', () => {
    expect(changeLabel(1000, 140)).toBe('86% smaller')
    expect(changeLabel(1000, 1120)).toBe('12% bigger')
    expect(changeLabel(1000, 999)).toBe('<1% smaller')
    expect(changeLabel(1000, 1000)).toBe('Same size')
  })
})
