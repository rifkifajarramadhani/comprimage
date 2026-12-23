// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import type { EncodeOptions } from '#/types/image.ts'
import { CompressControls } from './CompressControls.tsx'

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})
afterEach(cleanup)

const show = (value: EncodeOptions) =>
  render(<CompressControls value={value} onChange={() => {}} />)

it('shows PNG effort as automatic until the user sets it', () => {
  show({ format: 'image/png', quality: 0.8 })
  expect(screen.getByText('auto')).toBeTruthy()
  cleanup()
  show({ format: 'image/png', quality: 0.8, effort: 0.6 })
  expect(screen.queryByText('auto')).toBeNull()
  expect(screen.getByText('60')).toBeTruthy()
})

it('keeps the numeric default for other formats', () => {
  show({ format: 'image/webp', quality: 0.8 })
  expect(screen.queryByText('auto')).toBeNull()
  expect(screen.getByText('60')).toBeTruthy()
})
