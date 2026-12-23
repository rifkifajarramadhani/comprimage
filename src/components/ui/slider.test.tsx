// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { Slider } from './slider.tsx'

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

it('names the thumb, which is the element assistive tech focuses', () => {
  render(<Slider value={[40]} aria-label="Output quality" />)
  expect(screen.getByRole('slider', { name: 'Output quality' })).toBeTruthy()
})
