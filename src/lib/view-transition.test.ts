// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import {
  TRANSITION_ATTR,
  takeBrowserTransition,
  transitionView,
  watchBrowserTransitions,
} from './view-transition.ts'

const root = document.documentElement

function stubTransitions() {
  const finish: Array<() => void> = []
  document.startViewTransition = vi.fn((update: () => Promise<void>) => {
    const updateCallbackDone = update()
    return {
      updateCallbackDone,
      ready: Promise.reject(new DOMException('skipped', 'AbortError')),
      finished: new Promise<void>((resolve) => finish.push(resolve)),
    }
  }) as unknown as typeof document.startViewTransition
  return finish
}

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition')
  root.removeAttribute(TRANSITION_ATTR)
})

it('updates directly without browser support', () => {
  const update = vi.fn()
  transitionView(update)
  expect(update).toHaveBeenCalledOnce()
})

it('runs the update once and survives a skipped transition', () => {
  stubTransitions()
  const update = vi.fn()
  transitionView(update)
  expect(update).toHaveBeenCalledOnce()
})

it('keeps the marker until the newest transition ends', async () => {
  const finish = stubTransitions()
  transitionView(() => {}, 'theme')
  transitionView(() => {}, 'theme')
  finish[0]()
  await new Promise((resolve) => setTimeout(resolve))
  expect(root.getAttribute(TRANSITION_ATTR)).toBe('theme')
  finish[1]()
  await new Promise((resolve) => setTimeout(resolve))
  expect(root.hasAttribute(TRANSITION_ATTR)).toBe(false)
})

it('reports a navigation the browser animated, once', () => {
  watchBrowserTransitions()
  const goBack = (animated: boolean) =>
    window.dispatchEvent(
      Object.assign(new PopStateEvent('popstate'), {
        hasUAVisualTransition: animated,
      }),
    )

  goBack(true)
  expect(takeBrowserTransition()).toBe(true)
  expect(takeBrowserTransition()).toBe(false)

  goBack(false)
  expect(takeBrowserTransition()).toBe(false)
})
