import { expect, it } from 'vitest'
import type { EncodeOptions } from '#/types/image.ts'
import { applyPreset, describeQuality } from './quality-presets.ts'

const webp: EncodeOptions = { format: 'image/webp', quality: 0.8 }

it('recognises a preset, a custom value, and settings that override quality', () => {
  expect(describeQuality(webp).preset).toBe('balanced')
  expect(describeQuality({ ...webp, quality: 0.73 })).toMatchObject({
    preset: null,
    hint: 'Custom quality, 73.',
  })
  expect(describeQuality({ ...webp, lossless: true }).preset).toBeNull()
  expect(
    describeQuality({ ...webp, auto: { targetSsim: 0.97 } }).preset,
  ).toBeNull()
  expect(describeQuality({ ...webp, format: 'image/png' }).applies).toBe(false)
})

it('takes over from auto quality and lossless, keeping other options', () => {
  const next = applyPreset(
    { ...webp, effort: 0.9, lossless: true, auto: { targetSsim: 0.97 } },
    'smallest',
  )
  expect(next).toMatchObject({ quality: 0.6, effort: 0.9, lossless: false })
  expect(next.auto).toBeUndefined()
  expect(describeQuality(next).preset).toBe('smallest')
})
