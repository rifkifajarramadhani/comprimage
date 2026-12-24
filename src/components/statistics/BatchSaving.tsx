import { compressionStats } from '#/lib/compress.ts'
import {
  SavingCard,
  SavingFigure,
} from '#/components/statistics/SavingCard.tsx'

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
      <SavingCard>
        <p className="text-lg font-medium">
          {isProcessing ? 'Working on it…' : 'No results yet'}
        </p>
      </SavingCard>
    )
  }

  const { savedPercent, savings } = compressionStats(original, output)
  const grew = savings < 0

  return (
    <SavingCard tone={grew ? 'grew' : 'saved'}>
      <p>
        <SavingFigure value={savedPercent} />
        <span className="block text-lg leading-snug font-medium">
          {grew ? 'bigger' : 'smaller'},{' '}
          {done < total
            ? `${done} of ${total} images done`
            : `${total} ${total === 1 ? 'image' : 'images'} together`}
        </span>
      </p>
    </SavingCard>
  )
}
