import { useEffect, useRef, useState } from 'react'
import Monitor from 'lucide-react/icons/monitor'
import Moon from 'lucide-react/icons/moon'
import Sun from 'lucide-react/icons/sun'
import type { ThemePreference } from '#/lib/settings.ts'
import { DEFAULT_SETTINGS } from '#/lib/settings.ts'
import { useSettingsStore } from '#/stores/settings-store.ts'
import { resolveTheme } from '#/lib/theme.ts'
import { transitionView } from '#/lib/view-transition.ts'
import { cn } from '#/lib/utils.ts'

const OPTIONS: Array<{
  value: ThemePreference
  label: string
  icon: typeof Monitor
  /** How the icon turns when its theme is chosen. */
  turn: string
}> = [
  { value: 'system', label: 'System theme', icon: Monitor, turn: '' },
  {
    value: 'light',
    label: 'Light theme',
    icon: Sun,
    turn: 'motion-safe:in-data-[theme-pref=light]:rotate-90',
  },
  {
    value: 'dark',
    label: 'Dark theme',
    icon: Moon,
    turn: 'motion-safe:in-data-[theme-pref=dark]:-rotate-20',
  },
]

/**
 * Header control for the theme preference: a three-segment radiogroup for
 * system / light / dark.
 *
 * The active segment is painted by the `theme-current` variant, which reads the
 * `data-theme-pref` attribute that the no-FOUC script in __root.tsx sets before
 * first paint (see styles.css) — every route is prerendered, so a
 * React-rendered active state would flash the build-time default until
 * hydration. React drives only selection and ARIA here.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  // The persisted store rehydrates synchronously, so reading it during the
  // first client render would disagree with the prerendered HTML. Report the
  // build-time default until mounted, then sync — an attribute swap only, with
  // no visual consequence since CSS already has the active segment right.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const selected = hydrated ? theme : DEFAULT_SETTINGS.theme

  function select(value: ThemePreference, button: HTMLElement | null) {
    // `system` can resolve to what is already showing; then nothing repaints.
    if (!button || resolveTheme(value) === resolveTheme(theme)) {
      setTheme(value)
      return
    }
    const { top, right, bottom, left } = button.getBoundingClientRect()
    const { clientWidth, style } = document.documentElement
    style.setProperty(
      '--theme-origin',
      `${top}px ${clientWidth - right}px ${window.innerHeight - bottom}px ${left}px`,
    )
    transitionView(() => setTheme(value), 'theme')
  }

  // Roving focus: arrows move between segments and select, per the radiogroup
  // pattern; only the selected segment is in the tab order.
  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0
    if (step === 0) return
    event.preventDefault()
    const next = (index + step + OPTIONS.length) % OPTIONS.length
    select(OPTIONS[next].value, refs.current[next])
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn('inline-flex items-center rounded-md border', className)}
    >
      {OPTIONS.map(({ value, label, icon: Icon, turn }, index) => (
        <button
          key={value}
          ref={(node) => {
            refs.current[index] = node
          }}
          type="button"
          role="radio"
          data-pref={value}
          className={cn(
            'relative inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-(--motion-fast) ease-arrive hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus md:size-9 blocks:max-[421px]:w-10',
            // The marker is the underline the header uses for the current page.
            'after:absolute after:inset-x-1.5 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-brand after:transition-transform after:duration-(--motion-fast) after:ease-arrive blocks:after:bg-signal',
            'theme-current:text-brand theme-current:after:scale-x-100 blocks:theme-current:text-white',
          )}
          aria-checked={selected === value}
          tabIndex={selected === value ? 0 : -1}
          onClick={(event) => select(value, event.currentTarget)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >
          <Icon
            className={cn(
              'size-4 motion-safe:transition-[rotate] motion-safe:duration-400 motion-safe:ease-arrive',
              turn,
            )}
            aria-hidden
          />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  )
}
