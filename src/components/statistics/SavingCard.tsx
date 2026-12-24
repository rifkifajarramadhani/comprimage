import type { ComponentProps } from 'react'
import { cn } from '#/lib/utils.ts'
import { CountUp } from '#/components/statistics/CountUp.tsx'
import { percentLabel } from '#/lib/size-blocks.ts'

/**
 * The yellow answer. It turns red when the file grew, or there is no result.
 * The drop area becomes this card, so motion.css looks for its slot.
 */
export function SavingCard({
  tone = 'saved',
  className,
  ...props
}: ComponentProps<'div'> & { tone?: 'saved' | 'grew' }) {
  return (
    <div
      data-slot="saving-card"
      className={cn(
        'relative px-5 pt-4 pb-5',
        tone === 'grew'
          ? 'bg-danger-soft text-ink'
          : 'bg-signal text-signal-ink',
        className,
      )}
      {...props}
    />
  )
}

export function SavingFigure({ value }: { value: number }) {
  return (
    <strong className="block text-[clamp(4rem,7vw,6rem)] leading-[0.95] font-semibold tracking-[-0.03em]">
      <CountUp value={value} from={0} format={percentLabel} />
    </strong>
  )
}
