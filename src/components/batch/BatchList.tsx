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

function Status({ item }: { item: QueueItem }) {
  if (item.status === 'done' && item.result) {
    const grew = item.result.size > item.source.size
    return (
      <span
        className={cn(
          'inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap',
          grew ? 'text-danger' : 'text-success',
        )}
      >
        <CheckCircle2 className="motion-pop size-4 shrink-0" aria-hidden />
        <span className="sr-only">Done, </span>
        {changeLabel(item.source.size, item.result.size)}
      </span>
    )
  }
  if (item.status === 'error') {
    return (
      <span
        className="text-danger inline-flex items-center gap-2 text-xs font-medium"
        title={item.error}
      >
        <TriangleAlert className="motion-pop size-4" aria-hidden /> Error
      </span>
    )
  }
  return (
    <span className="text-muted-foreground inline-flex items-center gap-2 text-xs">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {item.status === 'processing' ? 'Processing…' : 'Queued'}
    </span>
  )
}

/** The source size as a bar, which shrinks to what is left of it. */
function SizeBar({ item }: { item: QueueItem }) {
  const share = item.result ? item.result.size / item.source.size : 1
  return (
    <span
      className="size-bar"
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
    <div
      data-slot="batch-list"
      className="border-border overflow-hidden border"
    >
      <div
        data-slot="batch-columns"
        className="text-muted-foreground border-border hidden min-h-10 grid-cols-[minmax(240px,1fr)_120px_120px_130px_84px] items-center border-b px-3 text-xs md:grid"
      >
        <span>File name</span>
        <span>Source</span>
        <span>Output</span>
        <span>Status</span>
        <span className="sr-only">Actions</span>
      </div>
      <ul ref={ref} aria-label="Batch queue" className="divide-border divide-y">
        {items.map((item) => (
          <li
            key={item.source.id}
            data-slot="batch-row"
            className="grid min-h-16 items-center gap-3 p-3 md:grid-cols-[minmax(240px,1fr)_120px_120px_130px_84px] md:gap-0 md:py-2"
          >
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={item.source.url}
                alt=""
                className="border-border h-11 w-16 shrink-0 rounded-sm border object-cover"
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
            <span className="text-muted-foreground mono text-xs">
              <span className="md:hidden">Source: </span>
              {formatBytes(item.source.size)}
            </span>
            <span className="text-muted-foreground mono relative min-w-16 text-xs">
              <span className="md:hidden">Output: </span>
              {item.result ? formatBytes(item.result.size) : '—'}
              <SizeBar item={item} />
            </span>
            <Status item={item} />
            <div className="flex items-center justify-end gap-1">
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
