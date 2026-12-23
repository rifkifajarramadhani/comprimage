// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import type { ProcessResult, SourceImage } from '#/types/image.ts'
import { SavingPanel } from './SavingPanel.tsx'

afterEach(cleanup)

const source = { width: 100, height: 100, size: 1000 } as SourceImage
const grown = (width: number) =>
  ({
    width,
    height: width,
    size: 2000,
    format: 'image/webp',
  }) as ProcessResult

it.each([
  ['blames the extra pixels when the image was enlarged', 200, /more pixels/],
  ['blames the original packing at the same size', 100, /well packed/],
])('%s', (_, width, message) => {
  render(
    <SavingPanel source={source} result={grown(width)} isProcessing={false} />,
  )
  expect(screen.getByText(message)).toBeTruthy()
})
