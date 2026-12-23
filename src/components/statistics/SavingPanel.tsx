import type { ProcessResult, SourceImage } from '#/types/image.ts'
import { compressionStats, qualityPercent } from '#/lib/compress.ts'
import { formatMeta } from '#/lib/convert.ts'
import { CountUp } from '#/components/statistics/CountUp.tsx'
import { percentLabel, shortBytes } from '#/lib/size-blocks.ts'

export function SavingPanel({
  source,
  result,
  isProcessing,
}: {
  source: SourceImage
  result: ProcessResult | null
  isProcessing: boolean
}) {
  if (!result) {
    return (
      <div className="saving-panel" data-tone="waiting">
        <p className="text-lg font-medium">
          {isProcessing ? 'Working on it…' : 'No result yet'}
        </p>
      </div>
    )
  }

  const { savedPercent, savings } = compressionStats(source.size, result.size)
  const grew = savings < 0
  const sameSize =
    source.width === result.width && source.height === result.height
  const enlarged = result.width * result.height > source.width * source.height
  const dimensions = `${result.width} × ${result.height}`

  return (
    <div className="saving-panel" data-tone={grew ? 'grew' : 'saved'}>
      {isProcessing && (
        <span className="saving-updating" aria-hidden>
          Updating…
        </span>
      )}
      <p>
        <strong className="saving-figure">
          <CountUp value={savedPercent} from={0} format={percentLabel} />
        </strong>
        <span className="block text-lg leading-snug font-medium">
          {grew ? 'bigger' : 'smaller'},{' '}
          {sameSize ? `same ${dimensions} size` : `now ${dimensions}`}
        </span>
      </p>
      {grew && (
        <p className="mt-2 text-sm leading-snug">
          {enlarged
            ? 'The result has more pixels than the original, so it takes more space.'
            : 'The original was already well packed. Try another format or a lower quality.'}
        </p>
      )}
      {result.chosenQuality !== undefined && (
        <p className="mt-1 text-sm">
          Auto quality settled on {qualityPercent(result.chosenQuality)}
        </p>
      )}
      <span role="status" className="sr-only">
        {isProcessing
          ? 'Updating result'
          : `${formatMeta(result.format).label} ready: ${shortBytes(result.size)}, ${percentLabel(savedPercent)} ${grew ? 'bigger' : 'smaller'}`}
      </span>
    </div>
  )
}
