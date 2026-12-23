import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { canMove, EASE, EASE_IN } from '#/lib/motion.ts'

/** Rows after this many arrive together, so a long list is not slow to appear. */
const MAX_STAGGER = 8

/**
 * Motion for a list whose children match `ids` in order: rows arrive one after
 * another, leave before they are removed, and the others close the gap.
 */
export function useListMotion<T extends HTMLElement>(
  ids: Array<string>,
): {
  ref: RefObject<T | null>
  /** Animate a row out, then call `done`. Calls it at once without motion. */
  leave: (id: string, done: () => void) => void
} {
  const ref = useRef<T>(null)
  const topsRef = useRef(new Map<string, number>())
  const leavingRef = useRef(new Set<string>())

  // Runs on every render: rows can change height without the ids changing.
  useLayoutEffect(() => {
    const rows = Array.from(ref.current?.children ?? []) as Array<HTMLElement>
    // Read every position before animating any row. offsetTop ignores transforms,
    // so rows still moving report where they are going.
    const tops = new Map(ids.map((id, index) => [id, rows[index]?.offsetTop]))
    const previous = topsRef.current
    topsRef.current = tops as Map<string, number>
    if (!canMove()) return

    let arrivals = 0
    ids.forEach((id, index) => {
      const before = previous.get(id)
      if (before === undefined) {
        rows[index].animate(
          { opacity: [0, 1], transform: ['translateY(10px)', 'none'] },
          {
            duration: 280,
            delay: Math.min(arrivals++, MAX_STAGGER) * 40,
            easing: EASE,
            fill: 'backwards',
          },
        )
        return
      }
      const distance = before - (tops.get(id) ?? before)
      if (distance === 0) return
      // Added to any move still running, so quick removals do not jump.
      rows[index].animate(
        { transform: [`translateY(${distance}px)`, 'translateY(0)'] },
        { duration: 260, easing: EASE, composite: 'add' },
      )
    })
  })

  const leave = (id: string, done: () => void) => {
    const row = ref.current?.children[ids.indexOf(id)]
    if (!row || !canMove()) {
      done()
      return
    }
    // A second press while the row is leaving.
    if (leavingRef.current.has(id)) return
    leavingRef.current.add(id)
    const finish = () => {
      leavingRef.current.delete(id)
      done()
    }
    row
      .animate(
        { opacity: [1, 0], transform: ['none', 'translateX(-16px)'] },
        { duration: 140, easing: EASE_IN, fill: 'forwards' },
      )
      .finished.then(finish, finish)
  }

  return { ref, leave }
}
