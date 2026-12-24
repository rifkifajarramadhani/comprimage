import type { CSSProperties } from 'react'
import { useState } from 'react'
import { MAX_BLOCKS, shortBytes, sizeBlocks } from '#/lib/size-blocks.ts'
import { cn } from '#/lib/utils.ts'

/**
 * File size as countable squares: green stays, pale leaves, red was added.
 * With no output yet every square is still there, so the first result visibly
 * empties the grid.
 */
export function SizeBlocks({
  original,
  output,
  busy = false,
  className,
}: {
  original: number
  output: number | null
  /** A new output is on its way. */
  busy?: boolean
  className?: string
}) {
  const { unit, kept, changed, grew } = sizeBlocks(original, output ?? original)
  const total = kept + changed
  // Squares change outward from where the edge was, so a small change on a slider
  // answers at once instead of waiting for its turn in the whole grid.
  const [edge, setEdge] = useState({ kept, from: total })
  if (edge.kept !== kept) setEdge({ kept, from: edge.kept })
  const difference = Math.abs(original - (output ?? original))

  return (
    <section
      aria-label="File size"
      className={cn('bg-surface px-5 pt-4 pb-5', className)}
    >
      <p className="flex flex-wrap items-baseline gap-x-7 gap-y-1">
        <strong className="text-brand text-2xl font-semibold">
          {output === null
            ? shortBytes(original)
            : grew
              ? `${shortBytes(original)} original`
              : `${shortBytes(output)} to keep`}
        </strong>
        {output !== null && difference > 0 && (
          <span className="text-danger text-lg">
            {shortBytes(difference)} {grew ? 'added' : 'gone'}
          </span>
        )}
        <span className="text-muted-foreground ml-auto text-xs">
          One square is {shortBytes(unit)}
        </span>
      </p>
      {/* The squares leave and arrive one by one: see motion.css. */}
      <div
        data-slot="size-blocks"
        data-busy={busy}
        className="mt-3 grid grid-flow-col grid-cols-17 grid-rows-[repeat(4,auto)] gap-[0.1875rem] *:aspect-square *:bg-kept *:data-[state=added]:bg-(--blocks-added) *:data-[state=empty]:bg-transparent *:data-[state=gone]:bg-(--blocks-gone) sm:max-w-6xl sm:grid-cols-33 sm:grid-rows-[repeat(2,auto)] sm:gap-1"
        aria-hidden
      >
        {Array.from({ length: MAX_BLOCKS }, (_, index) => (
          <i
            key={index}
            data-state={
              index >= total
                ? 'empty'
                : index < kept
                  ? 'kept'
                  : grew
                    ? 'added'
                    : 'gone'
            }
            style={
              {
                '--index': index,
                '--step': Math.abs(edge.from - index),
              } as CSSProperties
            }
          />
        ))}
      </div>
    </section>
  )
}
