// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useListMotion } from './use-list-motion.ts'

let leave: ReturnType<typeof useListMotion>['leave']
let finishRow: () => void
const animate = vi.fn((..._args: Array<unknown>) => ({
  finished: new Promise<void>((resolve) => {
    finishRow = resolve
  }),
}))

function List({ ids }: { ids: Array<string> }) {
  const motion = useListMotion<HTMLUListElement>(ids)
  leave = motion.leave
  return (
    <ul ref={motion.ref}>
      {ids.map((id) => (
        <li key={id}>{id}</li>
      ))}
    </ul>
  )
}

function allowMotion(allowed: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: !allowed }))
}

beforeEach(() => {
  Element.prototype.animate = animate as unknown as Element['animate']
  // Rows are 10px tall, in document order.
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(
    function (this: HTMLElement) {
      return Array.from(this.parentElement?.children ?? []).indexOf(this) * 10
    },
  )
})
afterEach(() => {
  cleanup()
  animate.mockClear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(Element.prototype, 'animate')
})

it('removes a row once, after it has left', async () => {
  allowMotion(true)
  render(<List ids={['a', 'b']} />)
  const done = vi.fn()
  leave('a', done)
  leave('a', done)
  expect(done).not.toHaveBeenCalled()
  await act(async () => finishRow())
  expect(done).toHaveBeenCalledOnce()
})

it('moves only the rows that changed place', () => {
  allowMotion(true)
  const { rerender } = render(<List ids={['a', 'b', 'c']} />)
  animate.mockClear()
  rerender(<List ids={['a', 'c']} />)
  expect(animate).toHaveBeenCalledOnce()
  expect(animate.mock.calls[0][0]).toEqual({
    transform: ['translateY(10px)', 'translateY(0)'],
  })
})

it('changes the list directly with reduced motion', () => {
  allowMotion(false)
  render(<List ids={['a']} />)
  const done = vi.fn()
  leave('a', done)
  expect(done).toHaveBeenCalledOnce()
  expect(animate).not.toHaveBeenCalled()
})
