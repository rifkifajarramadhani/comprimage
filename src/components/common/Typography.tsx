import type { ComponentProps } from 'react'
import { cn } from '#/lib/utils.ts'

export function PageTitle({ className, ...props }: ComponentProps<'h1'>) {
  return (
    <h1
      className={cn(
        'max-w-[24ch] text-[clamp(1.85rem,4vw,2.65rem)] leading-[1.12] font-bold tracking-[-0.045em]',
        'blocks:max-w-[22ch] blocks:text-[clamp(2.125rem,4.2vw,3.25rem)] blocks:leading-[1.08] blocks:font-semibold blocks:tracking-[-0.02em]',
        className,
      )}
      {...props}
    />
  )
}

export function PageDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      className={cn(
        'max-w-[68ch] text-[0.925rem] leading-[1.7] text-body-text blocks:text-lg blocks:leading-[1.55]',
        className,
      )}
      {...props}
    />
  )
}

/** The heading that opens a section of reading copy. */
export function SectionHeading({ className, ...props }: ComponentProps<'h2'>) {
  return (
    <h2
      className={cn(
        'text-xl font-bold tracking-[-0.03em] text-foreground',
        'blocks:max-w-[28ch] blocks:text-[clamp(1.625rem,2.4vw,2rem)] blocks:leading-[1.15] blocks:font-semibold blocks:tracking-[-0.015em]',
        className,
      )}
      {...props}
    />
  )
}

/**
 * A small capital label. Blocks has no such labels: there, one that is itself a
 * heading reads as a heading, and one that only sits above a heading (`p`) is
 * dropped.
 */
export function SectionLabel({
  as: Tag = 'p',
  className,
  ...props
}: ComponentProps<'p'> & { as?: 'p' | 'h2' | 'div' | 'span' }) {
  return (
    <Tag
      className={cn(
        'text-[0.72rem] leading-[1.4] font-semibold tracking-[0.14em] text-muted-foreground uppercase',
        Tag === 'p'
          ? 'blocks:hidden'
          : 'blocks:text-[1.375rem] blocks:tracking-[-0.01em] blocks:text-ink blocks:normal-case',
        className,
      )}
      {...props}
    />
  )
}
