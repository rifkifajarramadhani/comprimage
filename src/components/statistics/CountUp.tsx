import { useEffect, useRef, useState } from 'react'
import { canMove } from '#/lib/motion.ts'

/** Long enough to land with the last square of the grid beside it. */
const DURATION_MS = 700

/**
 * A number that counts to its value: from `from` when it first appears, and from
 * wherever it is when the value changes. Screen readers only get the value.
 */
export function CountUp({
  value,
  from,
  format,
}: {
  value: number
  from: number
  format: (value: number) => string
}) {
  const [shown, setShown] = useState(() => (canMove() ? from : value))
  const shownRef = useRef(shown)

  useEffect(() => {
    const show = (next: number) => {
      shownRef.current = next
      setShown(next)
    }
    const start = shownRef.current
    if (start === value) return
    if (!canMove()) {
      show(value)
      return
    }
    let frame = 0
    let startedAt: number | undefined
    const step = (now: number) => {
      startedAt ??= now
      const progress = Math.min(1, (now - startedAt) / DURATION_MS)
      const eased = 1 - (1 - progress) ** 3
      // Whole numbers on the way; only the end is exact.
      show(progress < 1 ? Math.round(start + (value - start) * eased) : value)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return (
    <>
      <span aria-hidden>{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
