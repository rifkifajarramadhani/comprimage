import type { CSSProperties } from 'react'

/**
 * The `$ command` Terminal shows in place of a heading, typed out on arrival.
 * Decoration only: pair it with a real heading for screen readers and crawlers.
 */
export function CommandLine({ command }: { command: string }) {
  return (
    <span
      aria-hidden
      style={{ '--characters': command.length } as CSSProperties}
    >
      <span className="command-prompt">$ </span>
      <span className="command-text">{command}</span>
      <span className="command-caret" />
    </span>
  )
}
