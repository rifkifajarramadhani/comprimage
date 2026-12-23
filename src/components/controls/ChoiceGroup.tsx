import type { CSSProperties } from 'react'
import { useId } from 'react'
import { cn } from '#/lib/utils.ts'

/** Native radios drawn as flat tiles: every option visible, one press away. */
export function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  joined = false,
  hint,
}: {
  label: string
  options: ReadonlyArray<{
    value: T
    label: string
    color?: string
    disabled?: boolean
  }>
  value: T | null
  onChange: (value: T) => void
  /** Draw as one strip rather than separate tiles. */
  joined?: boolean
  hint?: string
}) {
  const id = useId()
  return (
    <fieldset aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div
        className={cn(
          'grid',
          options.length === 2 ? 'grid-cols-2' : 'grid-cols-3',
          !joined && 'gap-2',
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="choice"
            style={
              option.color
                ? ({ '--choice': option.color } as CSSProperties)
                : undefined
            }
          >
            <input
              type="radio"
              className="sr-only"
              name={id}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
            />
            {option.color && <span className="choice-swatch" aria-hidden />}
            {option.label}
          </label>
        ))}
      </div>
      {hint && (
        <p
          id={`${id}-hint`}
          className="text-muted-foreground mt-2 text-xs leading-snug"
        >
          {hint}
        </p>
      )}
    </fieldset>
  )
}
