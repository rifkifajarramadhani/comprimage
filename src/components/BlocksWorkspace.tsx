import type { CSSProperties } from 'react'
import TriangleAlert from 'lucide-react/icons/triangle-alert'
import type { ProcessResult, SourceImage } from '#/types/image.ts'
import { DownloadButton } from '#/components/common/DownloadButton.tsx'
import { PrivacyNote } from '#/components/common/PrivacyNote.tsx'
import { Container } from '#/components/layout/Container.tsx'
import { BeforeAfter } from '#/components/preview/BeforeAfter.tsx'
import { SavingPanel } from '#/components/statistics/SavingPanel.tsx'
import { SizeBlocks } from '#/components/statistics/SizeBlocks.tsx'

/**
 * The loaded workspace in the Blocks design. On wide screens everything from
 * photo to Download fits one window; on phones the photo comes first and
 * Download stays pinned to the bottom edge.
 */
export function BlocksWorkspace({
  title,
  source,
  result,
  isProcessing,
  error,
  controls,
  onReplace,
  guide,
}: {
  title: string
  source: SourceImage
  result: ProcessResult | null
  isProcessing: boolean
  error: string | null
  controls: React.ReactNode
  onReplace: () => void
  guide?: React.ReactNode
}) {
  return (
    <Container>
      <h1 className="sr-only">{title}</h1>
      <div className="blocks-workspace">
        <div className="ws-file">
          <p className="truncate font-semibold" title={source.file.name}>
            {source.file.name}
          </p>
          <button
            type="button"
            className="text-info min-h-11 shrink-0 cursor-pointer px-1 font-medium underline underline-offset-4 hover:decoration-2"
            onClick={onReplace}
          >
            New image
          </button>
        </div>

        <div
          className="ws-view"
          style={
            {
              '--photo-ratio': `${source.width} / ${source.height}`,
            } as CSSProperties
          }
        >
          <BeforeAfter source={source} result={result} failed={!!error} />
        </div>

        <div className="ws-saving">
          {error ? (
            <div role="alert" className="saving-panel" data-tone="grew">
              <p className="flex items-start gap-3 font-medium">
                <TriangleAlert className="mt-1 size-5 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{error}</span>
              </p>
            </div>
          ) : (
            <SavingPanel
              source={source}
              result={result}
              isProcessing={isProcessing}
            />
          )}
        </div>

        <SizeBlocks
          className="ws-blocks"
          original={source.size}
          output={result?.size ?? null}
          busy={isProcessing}
        />

        <div className="ws-controls">{controls}</div>

        <div className="ws-download">
          <DownloadButton
            source={source}
            result={result}
            disabled={isProcessing}
            failed={!!error}
          />
          <PrivacyNote compact className="justify-center" />
        </div>
      </div>
      {guide}
    </Container>
  )
}
