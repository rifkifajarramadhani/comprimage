import { useState } from 'react'
import Download from 'lucide-react/icons/download'
import type { ProcessResult, SourceImage } from '#/types/image.ts'
import { FINAL_ACTION } from '#/components/common/action.ts'
import { Button } from '#/components/ui/button.tsx'
import { downloadBlob } from '#/lib/download.ts'
import { formatMeta, withExtension } from '#/lib/convert.ts'
import { cn } from '#/lib/utils.ts'

export function DownloadButton({
  source,
  result,
  disabled,
  failed = false,
}: {
  source: SourceImage
  result: ProcessResult | null
  disabled?: boolean
  /** Processing ended without a result. */
  failed?: boolean
}) {
  const [saves, setSaves] = useState(0)

  return (
    <Button
      size="lg"
      className={FINAL_ACTION}
      disabled={disabled || !result}
      onClick={() => {
        if (!result) return
        setSaves((count) => count + 1)
        downloadBlob(
          result.blob,
          withExtension(source.file.name, result.format),
        )
      }}
    >
      {/* A new key replays the drop on every save. */}
      <Download
        key={saves}
        data-icon="inline-start"
        className={cn(
          'size-4 blocks:size-6',
          saves > 0 && 'motion-safe:animate-save-drop',
        )}
      />
      {result
        ? `Download ${formatMeta(result.format).label}`
        : failed
          ? 'Nothing to download'
          : 'Preparing download…'}
    </Button>
  )
}
