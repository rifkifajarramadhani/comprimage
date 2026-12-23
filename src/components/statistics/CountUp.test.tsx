// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CountUp } from './CountUp.tsx'

const visible = (container: HTMLElement) =>
  container.querySelector('[aria-hidden]')?.textContent
const announced = (container: HTMLElement) =>
  container.querySelector('.sr-only')?.textContent
const count = (value: number) => (
  <CountUp value={value} from={0} format={(n) => `${n}%`} />
)

function allowMotion(allowed: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: !allowed }))
  Element.prototype.animate ??= vi.fn()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('counts up while announcing only the final value', () => {
  allowMotion(true)
  const { container } = render(count(86))
  expect(visible(container)).toBe('0%')
  expect(announced(container)).toBe('86%')
  act(() => vi.advanceTimersByTime(200))
  const middle = Number.parseInt(visible(container) ?? '', 10)
  expect(middle).toBeGreaterThan(0)
  expect(middle).toBeLessThan(86)
  act(() => vi.advanceTimersByTime(1000))
  expect(visible(container)).toBe('86%')
})

it('continues from where it is when the value changes midway', () => {
  allowMotion(true)
  const { container, rerender } = render(count(80))
  act(() => vi.advanceTimersByTime(400))
  const before = Number.parseInt(visible(container) ?? '', 10)
  rerender(count(20))
  expect(Number.parseInt(visible(container) ?? '', 10)).toBe(before)
  act(() => vi.advanceTimersByTime(1000))
  expect(visible(container)).toBe('20%')
})

it('shows the value at once with reduced motion', () => {
  allowMotion(false)
  const { container, rerender } = render(count(86))
  expect(visible(container)).toBe('86%')
  rerender(count(40))
  expect(visible(container)).toBe('40%')
})
