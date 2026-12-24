import CheckCircle2 from 'lucide-react/icons/circle-check'
import Download from 'lucide-react/icons/download'
import Loader2 from 'lucide-react/icons/loader-circle'
import TriangleAlert from 'lucide-react/icons/triangle-alert'
import X from 'lucide-react/icons/x'
import type { CSSProperties } from 'react'
import type { QueueItem } from '#/hooks/use-image-queue.ts'
import { useListMotion } from '#/hooks/use-list-motion.ts'
import { withExtension } from '#/lib/convert.ts'
import { downloadBlob } from '#/lib/download.ts'
import { formatBytes } from '#/lib/format.ts'
import { changeLabel } from '#/lib/size-blocks.ts'
import { cn } from '#/lib/utils.ts'
import { Button } from '#/components/ui/button.tsx'

/** Phones show Blocks rows on two lines; the status ends the second. */
const STATUS =
  'inline-flex items-center gap-2 text-xs blocks:max-md:col-[3/5] blocks:max-md:justify-self-end'

function Status({ item }: { item: QueueItem }) {
  if (item.status === 'done' && item.result) {
    const grew = item.result.size > item.source.size
    return (
      <span
        className={cn(
          STATUS,
          'font-medium whitespace-nowrap',
          grew ? 'text-danger' : 'text-success',
        )}
      >
        <CheckCircle2
          className="motion-safe:animate-pop size-4 shrink-0"
          aria-hidden
        />
        <span className="sr-only">Done, </span>
        {changeLabel(item.source.size, item.result.size)}
      </span>
    )
  }
  if (item.status === 'error') {
    return (
      <span
        className={cn(STATUS, 'font-medium text-danger')}
        title={item.error}
      >
        <TriangleAlert className="motion-safe:animate-pop size-4" aria-hidden />{' '}
        Error
      </span>
    )
  }
  return (
    <span className={cn(STATUS, 'text-muted-foreground')}>
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {item.status === 'processing' ? 'Processing…' : 'Queued'}
    </span>
  )
}

const COLUMNS =
  'md:grid-cols-[minmax(240px,1fr)_120px_120px_130px_84px] blocks:md:grid-cols-[minmax(0,1fr)_4.75rem_4.75rem_6.5rem_4.75rem] blocks:md:gap-x-2'

/** The source size as a bar, which shrinks to what is left of it. */
function SizeBar({ item }: { item: QueueItem }) {
  const share = item.result ? item.result.size / item.source.size : 1
  return (
    <span
      className={cn(
        // Out of the flow, so the sizes in a row stay on one line.
        'absolute top-[calc(100%+0.25rem)] left-0 h-[3px] w-16 bg-border',
        'before:block before:h-full before:origin-left before:scale-x-(--share) before:bg-line-strong data-[state=grew]:before:bg-danger data-[state=kept]:before:bg-success',
        // Filling up again waits, so a quick re-encode does not make it bounce.
        'motion-safe:before:[transition:scale_var(--motion-layout)_var(--motion-ease),background-color_var(--motion-deliberate)] motion-safe:data-[state=waiting]:before:delay-350',
      )}
      data-state={!item.result ? 'waiting' : share > 1 ? 'grew' : 'kept'}
      style={{ '--share': Math.min(1, share) } as CSSProperties}
      aria-hidden
    />
  )
}

export function BatchList({
  items,
  onRemove,
}: {
  items: Array<QueueItem>
  onRemove: (id: string) => void
}) {
  const { ref, leave } = useListMotion<HTMLUListElement>(
    items.map((item) => item.source.id),
  )

  return (
    <div className="overflow-hidden border blocks:border-0 blocks:bg-surface">
      <div
        className={cn(
          COLUMNS,
          'hidden min-h-10 items-center border-b px-3 text-xs text-muted-foreground md:grid blocks:px-5',
        )}
      >
        <span>File name</span>
        <span>Source</span>
        <span>Output</span>
        <span>Status</span>
        <span className="sr-only">Actions</span>
      </div>
      <ul ref={ref} aria-label="Batch queue" className="divide-y">
        {items.map((item) => (
          <li
            key={item.source.id}
            className={cn(
              COLUMNS,
              'grid min-h-16 items-center gap-3 p-3 md:gap-0 md:py-2 blocks:px-5',
              // Name and actions on one line, sizes and status under it.
              'blocks:max-md:grid-cols-[auto_auto_1fr_auto] blocks:max-md:gap-2',
            )}
          >
            <div className="flex min-w-0 items-center gap-3 blocks:max-md:[grid-area:1/1/2/4]">
              <img
                src={item.source.url}
                alt=""
                className="h-11 w-16 shrink-0 rounded-sm border object-cover blocks:w-11"
              />
              <div className="min-w-0">
                <p
                  className="text-foreground truncate text-sm font-medium"
                  title={item.source.file.name}
                >
                  {item.source.file.name}
                </p>
                {item.error && (
                  <p className="text-danger hidden text-xs blocks:block">
                    {item.error}
                  </p>
                )}
              </div>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              <span className="md:hidden blocks:max-md:sr-only">Source: </span>
              {formatBytes(item.source.size)}
              {/* Stands in for the words "Source:" and "Output:". */}
              <span className="hidden blocks:max-md:inline" aria-hidden>
                {' →'}
              </span>
            </span>
            <span className="relative min-w-16 font-mono text-xs text-muted-foreground tabular-nums">
              <span className="md:hidden blocks:max-md:sr-only">Output: </span>
              {item.result ? formatBytes(item.result.size) : '—'}
              <SizeBar item={item} />
            </span>
            <Status item={item} />
            <div className="flex items-center justify-end gap-1 blocks:max-md:[grid-area:1/4]">
              {item.status === 'done' && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    downloadBlob(
                      item.result!.blob,
                      withExtension(item.source.file.name, item.result!.format),
                    )
                  }
                  aria-label={`Download ${item.source.file.name}`}
                >
                  <Download aria-hidden />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  leave(item.source.id, () => onRemove(item.source.id))
                }
                aria-label={`Remove ${item.source.file.name}`}
              >
                <X aria-hidden />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
