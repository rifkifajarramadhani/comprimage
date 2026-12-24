import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import CheckCircle2 from 'lucide-react/icons/circle-check'
import Images from 'lucide-react/icons/images'
import Loader2 from 'lucide-react/icons/loader-circle'
import Package from 'lucide-react/icons/package'
import type { EncodeOptions, SourceImage } from '#/types/image.ts'
import type { ProcessOptions } from '#/lib/process.ts'
import { compressionStats } from '#/lib/compress.ts'
import { withExtension } from '#/lib/convert.ts'
import { useSettingsStore } from '#/stores/settings-store.ts'
import { downloadBlob } from '#/lib/download.ts'
import { formatBytes } from '#/lib/format.ts'
import { transitionView } from '#/lib/view-transition.ts'
import { zipBlobs } from '#/lib/zip.ts'
import type { ZipEntry } from '#/lib/zip.ts'
import { useImageQueue } from '#/hooks/use-image-queue.ts'
import { FINAL_ACTION } from '#/components/common/action.ts'
import { Container } from '#/components/layout/Container.tsx'
import { PageIntro } from '#/components/layout/PageIntro.tsx'
import { PrivacyNote } from '#/components/common/PrivacyNote.tsx'
import { Dropzone } from '#/components/upload/Dropzone.tsx'
import { BatchList } from '#/components/batch/BatchList.tsx'
import { OutputControls } from '#/components/controls/OutputControls.tsx'
import { BatchSaving } from '#/components/statistics/BatchSaving.tsx'
import { SizeBlocks } from '#/components/statistics/SizeBlocks.tsx'
import { useDesign } from '#/hooks/use-design.ts'
import { Button } from '#/components/ui/button.tsx'
import { ToolGuide } from '#/components/layout/ToolGuide.tsx'
import { createSeoHead } from '#/lib/seo.ts'
import { cn } from '#/lib/utils.ts'
import { SectionLabel } from '#/components/common/Typography.tsx'

const STEPS = [
  {
    title: 'Add the whole set at once',
    body: 'Select JPG, PNG, WebP, AVIF, or GIF files, up to 50 MiB and 25 megapixels each. A batch holds up to 50 loaded images and 100 megapixels in total, including later additions. Valid images stay in selection order; skipped files show a reason.',
  },
  {
    title: 'Set the output once, apply it to everything',
    body: 'One format, quality, and effort setting is applied across the entire set. Each file is processed independently, so a mix of sizes and source formats is fine.',
  },
  {
    title: 'Download the results as a single ZIP',
    body: 'The queue reports progress per file plus the combined size saving across the batch. When it finishes, one button packages every finished image into a ZIP that is assembled in the browser.',
  },
]

const NOTES = [
  {
    title: 'Files are processed in parallel',
    body: 'A pool of Web Workers runs the codecs off the main thread, so the interface stays responsive and several images encode at the same time. The queue fills each worker as it becomes free rather than processing strictly one at a time.',
  },
  {
    title: 'Concurrency is tunable',
    body: 'The worker count defaults to the number of logical cores your device reports and can be changed in Settings, up to a maximum of eight. Raising it speeds up large batches; lowering it leaves more CPU for everything else while a slow AVIF batch runs.',
  },
  {
    title: 'Encoding cost varies by format',
    body: 'A batch encoded to WebP finishes far faster than the same batch encoded to AVIF at high effort. For a large set, it is worth testing your settings on a single image first on the compress page.',
  },
  {
    title: 'Nothing leaves the machine',
    body: 'Batch mode has exactly the same privacy properties as the single-image tools: every file is decoded, encoded, and zipped locally. No batch is ever uploaded, and closing the tab discards everything.',
  },
]

export const Route = createFileRoute('/batch')({
  component: BatchPage,
  head: () =>
    createSeoHead({
      path: '/batch',
      title: 'Batch Compress and Convert Images | Comprimage',
      description:
        'Compress or convert multiple images with one set of options, then download a ZIP. Every file is processed locally in your browser.',
      breadcrumb: 'Batch processing',
    }),
})

function BatchPage() {
  const settings = useSettingsStore.getState()
  const activeDesign = useDesign()
  const [encode, setEncode] = useState<EncodeOptions>({
    format: settings.defaultFormat,
    quality: settings.defaultQuality,
  })
  const [zipping, setZipping] = useState(false)
  const [zipError, setZipError] = useState<string | null>(null)
  const [importResetKey, setImportResetKey] = useState(0)

  const options: ProcessOptions = { encode }

  const {
    items,
    doneCount,
    errorCount,
    isProcessing,
    addSources,
    remove,
    clear,
    getUsage,
  } = useImageQueue(options)

  // The empty page is prerendered, so it switches designs through CSS alone.
  const loaded = items.length > 0
  const design = loaded ? activeDesign : 'terminal'

  // Aggregate savings across everything that has finished, plus total source size.
  const totals = useMemo(() => {
    let original = 0
    let output = 0
    let allOriginal = 0
    for (const item of items) {
      allOriginal += item.source.size
      if (item.status === 'done' && item.result) {
        original += item.source.size
        output += item.result.size
      }
    }
    return {
      original,
      output,
      allOriginal,
      ...compressionStats(original, output),
    }
  }, [items])

  // Only the first images in and the last one out change the layout.
  const openImages = (images: Array<SourceImage>) =>
    items.length === 0
      ? transitionView(() => addSources(images))
      : addSources(images)
  const removeImage = (id: string) =>
    items.length === 1 ? transitionView(() => remove(id)) : remove(id)

  const downloadAll = async () => {
    const entries: Array<ZipEntry> = items
      .filter((it) => it.status === 'done' && it.result)
      .map((it) => ({
        name: withExtension(it.source.file.name, it.result!.format),
        blob: it.result!.blob,
      }))
    if (entries.length === 0) return
    setZipping(true)
    setZipError(null)
    try {
      const zip = await zipBlobs(entries)
      downloadBlob(zip, 'comprimage-batch.zip')
    } catch (error) {
      setZipError(
        error instanceof Error
          ? error.message
          : 'Could not package the ZIP archive. Try downloading files individually.',
      )
    } finally {
      setZipping(false)
    }
  }

  return (
    <Container className="py-7 sm:py-9">
      <PageIntro
        title="Batch compress and convert images"
        description="Apply one output setting to a group of images and download the finished files together as a ZIP."
        className="mb-6"
        condensed={loaded}
      />

      <div
        className={cn(
          'grid lg:grid-cols-[280px_minmax(0,1fr)]',
          // Blocks: one column in the order saving, files, choices, Download,
          // then files on the left and the rest in a rail on the right.
          loaded
            ? 'blocks:flex blocks:flex-col blocks:gap-4 blocks:lg:grid blocks:lg:grid-cols-[minmax(0,1fr)_21.5rem] blocks:lg:gap-x-6'
            : 'blocks:block',
        )}
      >
        <aside
          className={cn(
            'h-fit border p-5 lg:sticky lg:top-[72px] lg:border-r-0',
            // Nothing to set until there are images.
            loaded
              ? 'blocks:contents blocks:lg:top-19 blocks:lg:flex blocks:lg:max-h-[calc(100svh-5.5rem)] blocks:lg:flex-col blocks:lg:border-0 blocks:lg:p-0 blocks:lg:[grid-area:1/2]'
              : 'blocks:hidden',
          )}
        >
          <div className="flex items-center justify-between blocks:order-3 blocks:-mb-2 blocks:lg:order-none blocks:lg:mb-0 blocks:lg:min-h-12">
            <SectionLabel as="span">Batch options</SectionLabel>
            {loaded && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setZipError(null)
                  transitionView(clear)
                  setImportResetKey((key) => key + 1)
                }}
              >
                Clear all
              </Button>
            )}
          </div>
          {design === 'blocks' && (
            <BatchSaving
              original={totals.original}
              output={totals.output}
              done={doneCount}
              total={items.length}
              isProcessing={isProcessing}
            />
          )}
          <div className="mt-6 flex flex-col gap-5 blocks:contents blocks:lg:mt-0 blocks:lg:flex blocks:lg:min-h-0 blocks:lg:gap-0">
            <div className="contents blocks:order-3 blocks:grid blocks:gap-5 blocks:bg-surface blocks:p-5 blocks:lg:scrollbar-thin blocks:lg:scrollbar-thumb-line-strong blocks:lg:scrollbar-track-transparent blocks:lg:min-h-0 blocks:lg:overflow-y-auto">
              <OutputControls
                value={encode}
                onChange={setEncode}
                label="Convert to"
                choiceLabel="Convert to"
                design={design}
              />
            </div>
            <div className="border-t pt-5 blocks:sticky blocks:bottom-0 blocks:z-10 blocks:order-4 blocks:border-t-0 blocks:bg-background blocks:pt-0 blocks:pb-2.5 blocks:lg:static">
              <Button
                size="lg"
                className={FINAL_ACTION}
                disabled={doneCount === 0 || isProcessing || zipping}
                onClick={downloadAll}
              >
                {zipping ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : (
                  <Package
                    className={
                      doneCount > 0 && !isProcessing
                        ? 'motion-safe:animate-ready'
                        : undefined
                    }
                    data-icon="inline-start"
                  />
                )}
                {zipping ? 'Zipping…' : `Download all (${doneCount})`}
              </Button>
              {zipError && (
                <p role="alert" className="text-danger mt-2 text-xs">
                  {zipError}
                </p>
              )}
            </div>
            <PrivacyNote compact className="blocks:order-5" />
          </div>
        </aside>

        <div
          className={cn(
            'flex min-w-0 flex-col border p-4 sm:p-5 blocks:border-0 blocks:p-0',
            loaded && 'blocks:order-2 blocks:lg:[grid-area:1/1]',
          )}
        >
          <div
            className={
              loaded
                ? 'mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'
                : undefined
            }
          >
            {loaded && (
              <div className="blocks:sr-only">
                <h2 className="text-foreground text-lg font-semibold">
                  Process images in bulk
                </h2>
                <p className="text-muted-foreground mt-1 text-xs">
                  Queue updates as each local worker finishes.
                </p>
              </div>
            )}
            <Dropzone
              multiple
              compact={loaded}
              onImages={openImages}
              getExistingUsage={getUsage}
              resetKey={importResetKey}
            />
          </div>

          {items.length === 0 ? (
            <div className="text-muted-foreground mt-4 flex items-start gap-3 px-2 py-2 text-sm">
              <Images
                className="text-brand mt-0.5 size-5 shrink-0"
                aria-hidden
              />
              <p>
                Add several images at once. They will be processed in parallel
                using{' '}
                <span className="blocks:hidden">the settings on the left.</span>
                <span className="hidden blocks:inline">
                  one set of options, which you choose next.
                </span>
              </p>
            </div>
          ) : (
            <>
              {design === 'blocks' && (
                <SizeBlocks
                  className="mb-3"
                  original={
                    doneCount > 0 ? totals.original : totals.allOriginal
                  }
                  output={doneCount > 0 ? totals.output : null}
                  busy={isProcessing}
                />
              )}
              <BatchList items={items} onRemove={removeImage} />
              <div
                role="status"
                className="relative flex flex-wrap items-center gap-x-5 gap-y-2 border-x border-b px-4 py-3 text-xs blocks:border-x-0 blocks:border-t blocks:border-b-0 blocks:bg-surface blocks:px-5"
              >
                {/* How much of the queue is finished. It fills before it fades. */}
                <span
                  className="absolute inset-x-0 -top-px h-[3px] origin-left bg-brand opacity-0 [transition:transform_var(--motion-layout)_var(--motion-ease),opacity_var(--motion-deliberate)_var(--motion-layout)] data-[active=true]:opacity-100 data-[active=true]:delay-0"
                  data-active={isProcessing}
                  style={{
                    transform: `scaleX(${(doneCount + errorCount) / items.length})`,
                  }}
                  aria-hidden
                />
                <span className="text-foreground font-mono tabular-nums">
                  {items.length} files · {formatBytes(totals.allOriginal)}
                  {doneCount > 0 && ` → ${formatBytes(totals.output)}`}
                </span>
                {totals.savings > 0 && (
                  <span className="text-success blocks:hidden">
                    · {totals.savedPercent.toFixed(0)}% smaller
                  </span>
                )}
                {isProcessing && (
                  <span className="text-muted-foreground inline-flex items-center gap-2">
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    {doneCount} of {items.length} done
                  </span>
                )}
                {!isProcessing && doneCount > 0 && (
                  <span className="text-success inline-flex items-center gap-2 font-medium">
                    <CheckCircle2
                      className="motion-safe:animate-pop size-3.5"
                      aria-hidden
                    />
                    {errorCount > 0
                      ? `${doneCount} of ${items.length} done`
                      : 'All done'}
                  </span>
                )}
                {errorCount > 0 && (
                  <span className="text-danger">· {errorCount} failed</span>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <ToolGuide
        heading="How to compress or convert many images at once"
        intro="Processing a folder one file at a time is the slowest part of preparing images for the web. Batch mode applies a single set of options across the whole set in parallel, then hands back one ZIP — without any of it leaving your machine."
        steps={STEPS}
        notes={NOTES}
      />
    </Container>
  )
}
