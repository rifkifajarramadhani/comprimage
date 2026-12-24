import { useCallback, useEffect, useRef, useState } from 'react'
import type { FileRejection } from 'react-dropzone'
import { useDropzone } from 'react-dropzone'
import FolderOpen from 'lucide-react/icons/folder-open'
import ImageUp from 'lucide-react/icons/image-up'
import Loader2 from 'lucide-react/icons/loader-circle'
import ShieldCheck from 'lucide-react/icons/shield-check'
import type { SourceImage } from '#/types/image.ts'
import {
  ACCEPTED_TYPES,
  MAX_FILE_BYTES,
  importImages,
  releaseSourceImage,
} from '#/lib/source.ts'
import type { BatchUsage, ImportRejection } from '#/lib/source.ts'
import { CTA } from '#/components/common/action.ts'
import { Button } from '#/components/ui/button.tsx'
import { cn } from '#/lib/utils.ts'
import { SectionLabel } from '#/components/common/Typography.tsx'

const DROPZONE_ACCEPT = Object.fromEntries(
  ACCEPTED_TYPES.map((type) => [type, [] as Array<string>]),
)

export function Dropzone({
  onImage,
  onImages,
  multiple = false,
  compact = false,
  className,
  existingUsage,
  getExistingUsage,
  resetKey,
}: {
  /** Single-image callback (default mode). */
  onImage?: (image: SourceImage) => void
  /** Multi-image callback, used when `multiple` is set. */
  onImages?: (images: Array<SourceImage>) => void
  multiple?: boolean
  compact?: boolean
  className?: string
  existingUsage?: BatchUsage
  getExistingUsage?: () => BatchUsage
  resetKey?: number
}) {
  const [errors, setErrors] = useState<Array<ImportRejection>>([])
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [cancelled, setCancelled] = useState(false)
  const mountedRef = useRef(false)
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      controllerRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (controllerRef.current) {
      controllerRef.current.abort()
      setCancelled(true)
    }
  }, [resetKey])

  const onDrop = useCallback(
    async (accepted: Array<File>, fileRejections: Array<FileRejection>) => {
      if (controllerRef.current) return
      const initialErrors = fileRejections.map(({ file, errors: reasons }) => ({
        file,
        reason: reasons
          .map(({ code }) =>
            code === 'file-too-large'
              ? 'File exceeds the 50 MiB size limit.'
              : code === 'too-many-files'
                ? 'Choose one image at a time.'
                : 'Choose JPG, PNG, WebP, AVIF, or GIF.',
          )
          .join(' '),
      }))
      setErrors(initialErrors)
      setAttempt((count) => count + 1)
      setCancelled(false)
      if (!accepted.length) return
      const controller = new AbortController()
      controllerRef.current = controller
      setBusy(true)
      let owned: Array<SourceImage> = []
      try {
        const result = await importImages(
          accepted,
          getExistingUsage?.() ?? existingUsage,
          controller.signal,
        )
        owned = result.accepted
        controller.signal.throwIfAborted()
        setErrors([...initialErrors, ...result.rejected])
        if (owned.length) {
          if (multiple && onImages) {
            onImages(owned)
            owned = []
          } else if (!multiple && onImage) {
            onImage(owned[0])
            owned = owned.slice(1)
          }
        }
      } catch (error) {
        if (!controller.signal.aborted)
          setErrors([
            ...initialErrors,
            {
              file: accepted[0],
              reason:
                error instanceof Error
                  ? error.message
                  : 'Could not import images.',
            },
          ])
      } finally {
        for (const source of owned) releaseSourceImage(source)
        if (controllerRef.current === controller) {
          controllerRef.current = null
          if (mountedRef.current) setBusy(false)
        }
      }
    },
    [existingUsage, getExistingUsage, multiple, onImage, onImages],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: DROPZONE_ACCEPT,
    maxSize: MAX_FILE_BYTES,
    multiple,
    disabled: busy,
  })

  const cancelImport = () => {
    controllerRef.current?.abort()
    setCancelled(true)
    // Stay locked until any uninterruptible browser decode has been cleaned up.
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div
        {...getRootProps({
          role: 'button',
          'aria-label': multiple ? 'Add images' : 'Choose image',
        })}
        data-slot="dropzone"
        data-compact={compact}
        data-active={isDragActive}
        aria-busy={busy}
        aria-disabled={busy}
        className={cn(
          'group relative flex cursor-pointer items-center justify-center border text-center transition-[background-color,border-color,box-shadow] duration-150 focus-within:ring-2 focus-within:ring-ring/25 terminal:outline-none',
          compact
            ? [
                'min-h-11 rounded-sm px-4',
                busy || !isDragActive
                  ? 'border-input bg-background'
                  : 'border-primary bg-brand-soft',
                !busy &&
                  !isDragActive &&
                  'hover:border-primary hover:bg-surface',
              ]
            : [
                'min-h-72 flex-col gap-4 rounded-2xl border-dashed border-[color-mix(in_srgb,var(--brand)_38%,var(--line))] bg-surface px-6 py-12 hover:border-brand hover:bg-brand-soft data-[active=true]:border-brand data-[active=true]:bg-brand-soft',
                // Yellow in both themes, so its text colours are fixed too: see
                // the drop area palette in blocks.css.
                'blocks:min-h-76 blocks:rounded-none blocks:border-2 blocks:border-signal-edge blocks:bg-signal blocks:text-signal-ink blocks:focus-visible:outline-navy blocks:dark:focus-visible:outline-white',
                'blocks:hover:border-solid blocks:hover:border-signal-ink blocks:hover:bg-signal-hover blocks:data-[active=true]:border-solid blocks:data-[active=true]:border-signal-ink blocks:data-[active=true]:bg-signal-hover',
              ],
          busy && 'cursor-wait',
        )}
      >
        <input {...getInputProps()} aria-label="Upload image" />
        {!compact && (
          <SectionLabel
            as="span"
            className="absolute top-4 left-4 blocks:hidden"
          >
            Input
          </SectionLabel>
        )}
        {!compact && (
          <span className="flex size-11 items-center justify-center rounded-sm bg-brand-soft text-brand blocks:bg-transparent blocks:text-foreground">
            {busy ? (
              <Loader2
                className="size-6 animate-spin blocks:size-10"
                aria-hidden
              />
            ) : (
              // Lifts to meet the file, then waits for it to land.
              <ImageUp
                className="size-6 ease-arrive motion-safe:transition-transform motion-safe:duration-(--motion-deliberate) motion-safe:group-hover:-translate-y-1 motion-safe:group-data-[active=true]:translate-y-0 motion-safe:group-data-[active=true]:animate-drop-ready blocks:size-10"
                aria-hidden
              />
            )}
          </span>
        )}
        {compact ? (
          <span className="text-foreground inline-flex items-center gap-2 text-sm font-medium">
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <FolderOpen className="size-4" aria-hidden />
            )}
            {busy
              ? cancelled
                ? 'Cancelling import…'
                : 'Reading images…'
              : 'Add more images'}
          </span>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm font-semibold text-foreground blocks:text-[1.625rem] blocks:leading-[1.2]">
                {busy
                  ? cancelled
                    ? 'Cancelling import…'
                    : 'Reading images…'
                  : isDragActive
                    ? 'Drop images here'
                    : multiple
                      ? 'Drop images here'
                      : 'Drop an image here'}
              </p>
              {!isDragActive && (
                <span
                  className={cn(
                    CTA,
                    'h-10 bg-background px-4 group-hover:bg-brand-soft group-hover:text-brand-ink',
                  )}
                >
                  <FolderOpen className="size-4" aria-hidden />
                  Browse files
                </span>
              )}
              <p className="text-muted-foreground text-sm">
                JPG, PNG, WebP, AVIF or GIF · 50 MiB and 25 MP per image
              </p>
            </div>
            <p className="text-success flex items-center gap-2 text-xs">
              <ShieldCheck className="text-success size-4" aria-hidden />
              Processed on your device
            </p>
          </>
        )}
      </div>
      {multiple && (
        <p className="text-muted-foreground text-xs">
          Up to 50 loaded images and 100 MP per batch. Two images are read at a
          time.
        </p>
      )}
      {busy && (
        <Button
          variant="outline"
          size="sm"
          onClick={cancelImport}
          disabled={cancelled}
        >
          Cancel import
        </Button>
      )}
      {cancelled && (
        <p role="status" className="text-muted-foreground text-sm">
          {busy
            ? 'Cancelling import. Waiting for the current images to finish reading.'
            : 'Import cancelled. No new images were added.'}
        </p>
      )}
      {errors.length > 0 && (
        <ul
          // A new key repeats the shake when the same file is refused again.
          key={attempt}
          role="alert"
          className="motion-safe:animate-refuse text-danger space-y-1 text-sm"
        >
          {errors.map(({ file, reason }, index) => (
            <li key={`${index}-${file.name}`} className="break-words">
              {file.name}: {reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
