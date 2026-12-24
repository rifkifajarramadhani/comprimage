import { cn } from '#/lib/utils.ts'
import { PageDescription, PageTitle } from '#/components/common/Typography.tsx'

export function PageIntro({
  title,
  description,
  condensed = false,
  className,
}: {
  title: string
  description: string
  /** Blocks steps back once the work below matters more. */
  condensed?: boolean
  className?: string
}) {
  return (
    <header className={cn('flex max-w-4xl flex-col gap-3', className)}>
      <PageTitle
        className={cn(
          condensed &&
            'blocks:max-w-none blocks:text-[1.625rem] blocks:leading-[1.08]',
        )}
      >
        {title}
      </PageTitle>
      <PageDescription className={cn(condensed && 'blocks:hidden')}>
        {description}
      </PageDescription>
    </header>
  )
}
