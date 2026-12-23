import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { canMove, EASE } from '#/lib/motion.ts'

/**
 * Slides the marker of the current nav link over from the previous one.
 *
 * Every link renders its own marker and CSS shows the current one, so the
 * prerendered page is right without script. This only plays the difference. It
 * is not a view transition because the router marks the new link on click, before
 * a transition takes its first snapshot.
 */
export function useNavMarker(
  containerRef: RefObject<HTMLElement | null>,
  pathname: string,
) {
  const previousRef = useRef<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const marker = containerRef.current?.querySelector(
      '[aria-current="page"] > [data-slot="nav-marker"]',
    )
    const box = marker?.getBoundingClientRect()
    const previous = previousRef.current
    // Zero width: the links are hidden on small screens.
    previousRef.current = box?.width ? box : null
    if (!marker || !box?.width || !previous || !canMove()) return

    const animation = marker.animate(
      {
        transform: [
          `translateX(${previous.left - box.left}px) scaleX(${previous.width / box.width})`,
          'none',
        ],
      },
      { duration: 320, easing: EASE },
    )
    return () => animation.cancel()
  }, [containerRef, pathname])
}
