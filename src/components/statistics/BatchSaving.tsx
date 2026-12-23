import { compressionStats } from '#/lib/compress.ts'
import { CountUp } from '#/components/statistics/CountUp.tsx'
import { percentLabel } from '#/lib/size-blocks.ts'

/** The combined saving of every finished image in a batch. */
export function BatchSaving({
  original,
  output,
  done,
  total,
  isProcessing,
}: {
  original: number
  output: number
  done: number
  total: number
  isProcessing: boolean
}) {
  if (done === 0) {
    return (
      <div className="saving-panel" data-tone="waiting">
        <p className="text-lg font-medium">
          {isProcessing ? 'Working on it…' : 'No results yet'}
        </p>
      </div>
    )
  }

  const { savedPercent, savings } = compressionStats(original, output)
  const grew = savings < 0

  return (
    <div className="saving-panel" data-tone={grew ? 'grew' : 'saved'}>
      <p>
        <strong className="saving-figure">
          <CountUp value={savedPercent} from={0} format={percentLabel} />
        </strong>
        <span className="block text-lg leading-snug font-medium">
          {grew ? 'bigger' : 'smaller'},{' '}
          {done < total
            ? `${done} of ${total} images done`
            : `${total} ${total === 1 ? 'image' : 'images'} together`}
        </span>
      </p>
    </div>
  )
}
