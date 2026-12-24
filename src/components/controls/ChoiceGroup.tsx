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
  const selected = options.findIndex((option) => option.value === value)
  return (
    <fieldset aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div
        className={cn(
          'grid',
          options.length === 2 ? 'grid-cols-2' : 'grid-cols-3',
          // One strip, one marker: it slides to the choice you make.
          joined
            ? 'relative isolate bg-surface-raised before:absolute before:inset-y-0 before:left-0 before:-z-1 before:w-[calc(100%/var(--count))] before:translate-x-[calc(max(var(--selected),0)*100%)] before:bg-info before:opacity-0 before:[transition:translate_260ms_var(--motion-ease),opacity_var(--motion-fast)_var(--motion-ease)] data-[selected=true]:before:opacity-100'
            : 'gap-2',
        )}
        style={
          joined
            ? ({
                '--count': options.length,
                '--selected': selected,
              } as CSSProperties)
            : undefined
        }
        data-selected={selected >= 0 && !options[selected].disabled}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'relative flex min-h-11 cursor-pointer items-center justify-center gap-2 px-1 text-sm leading-normal font-medium whitespace-nowrap text-ink transition-colors duration-(--motion-fast) ease-arrive [--choice:var(--info)] hover:bg-brand-soft',
              'has-checked:text-choice-ink has-focus-visible:z-1 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
              'has-disabled:cursor-not-allowed has-disabled:text-muted-foreground has-disabled:opacity-65',
              joined
                ? 'has-checked:bg-transparent has-disabled:bg-transparent'
                : 'bg-surface-raised has-checked:bg-(--choice) has-disabled:bg-surface-raised',
            )}
            style={
              option.color
                ? ({ '--choice': option.color } as CSSProperties)
                : undefined
            }
          >
            <input
              type="radio"
              className="peer sr-only"
              name={id}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
            />
            {option.color && (
              <span
                className="size-3 bg-(--choice) peer-checked:bg-choice-ink"
                aria-hidden
              />
            )}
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
