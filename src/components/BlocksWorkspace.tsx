import type { CSSProperties } from 'react'
import TriangleAlert from 'lucide-react/icons/triangle-alert'
import type { ProcessResult, SourceImage } from '#/types/image.ts'
import { DownloadButton } from '#/components/common/DownloadButton.tsx'
import { PrivacyNote } from '#/components/common/PrivacyNote.tsx'
import { Container } from '#/components/layout/Container.tsx'
import { BeforeAfter } from '#/components/preview/BeforeAfter.tsx'
import { SavingCard } from '#/components/statistics/SavingCard.tsx'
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
      <div className="flex flex-col pt-3 pb-6 lg:grid lg:h-[calc(100svh-4rem)] lg:max-h-288 lg:min-h-152 lg:grid-cols-[minmax(0,1fr)_21.5rem] lg:grid-rows-[auto_auto_minmax(0,1fr)_auto_auto] lg:gap-x-6 lg:[grid-template-areas:'view_file'_'view_saving'_'view_controls'_'blocks_controls'_'blocks_download']">
        <div className="flex min-h-11 items-center justify-between gap-4 lg:[grid-area:file]">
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
          className="lg:min-h-0 lg:[grid-area:view]"
          style={
            {
              '--photo-ratio': `${source.width} / ${source.height}`,
            } as CSSProperties
          }
        >
          <BeforeAfter source={source} result={result} failed={!!error} />
        </div>

        <div className="mt-4 lg:mt-0 lg:[grid-area:saving]">
          {error ? (
            <SavingCard role="alert" tone="grew">
              <p className="flex items-start gap-3 font-medium">
                <TriangleAlert className="mt-1 size-5 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{error}</span>
              </p>
            </SavingCard>
          ) : (
            <SavingPanel
              source={source}
              result={result}
              isProcessing={isProcessing}
            />
          )}
        </div>

        <SizeBlocks
          className="border-b lg:mt-3 lg:self-end lg:border-b-0 lg:[grid-area:blocks]"
          original={source.size}
          output={result?.size ?? null}
          busy={isProcessing}
        />

        <div className="grid content-start bg-surface p-5 lg:scrollbar-thin lg:scrollbar-thumb-line-strong lg:scrollbar-track-transparent lg:overflow-y-auto lg:[grid-area:controls]">
          {controls}
        </div>

        <div className="sticky bottom-0 z-10 bg-background pb-2.5 lg:static lg:pb-0 lg:[grid-area:download]">
          <DownloadButton
            source={source}
            result={result}
            disabled={isProcessing}
            failed={!!error}
          />
          <PrivacyNote
            compact
            className="mt-2.5 justify-center text-body-text"
          />
        </div>
      </div>
      {guide}
    </Container>
  )
}
