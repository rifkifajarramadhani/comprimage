/** Easings shared with styles/motion.css, for animations started from script. */
export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)'

/**
 * Whether movement may play. False on the server, in test environments without
 * the APIs, and for visitors who asked for reduced motion.
 */
export function canMove(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    typeof Element.prototype.animate === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
