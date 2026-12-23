import { flushSync } from 'react-dom'

/** Attribute on <html> naming a transition that needs its own styles. */
export const TRANSITION_ATTR = 'data-transition'

let latest = 0

/**
 * Run a state update as a view transition (styled in styles/motion.css), or
 * directly where the browser has none. The update always runs exactly once, even
 * when a newer transition cuts this one short.
 */
export function transitionView(update: () => void, kind?: 'theme'): void {
  if (
    typeof document === 'undefined' ||
    typeof document.startViewTransition !== 'function' ||
    document.visibilityState === 'hidden'
  ) {
    update()
    return
  }

  const root = document.documentElement
  const id = ++latest
  if (kind) root.setAttribute(TRANSITION_ATTR, kind)
  else root.removeAttribute(TRANSITION_ATTR)

  const transition = document.startViewTransition(async () => {
    flushSync(update)
    // State set from effects (the batch queue does this) lands a task later.
    // Frames are paused in here, so wait on a timer rather than a frame.
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  // Rejects when skipped, which is normal when transitions overlap.
  transition.ready.catch(() => {})
  transition.finished
    .catch(() => {})
    .finally(() => {
      if (id === latest) root.removeAttribute(TRANSITION_ATTR)
    })
}

let browserAnimated = false

/**
 * Notice when the browser has already animated going back or forward itself, as
 * Safari does for a swipe. Call once, before anything navigates.
 */
export function watchBrowserTransitions(): void {
  if (typeof window === 'undefined') return
  // Capture, so this is known before the router reacts to the same event.
  window.addEventListener(
    'popstate',
    (event) => {
      browserAnimated = event.hasUAVisualTransition === true
    },
    { capture: true },
  )
}

/** Whether the browser animated the current navigation. Answers once for each. */
export function takeBrowserTransition(): boolean {
  const animated = browserAnimated
  browserAnimated = false
  return animated
}
