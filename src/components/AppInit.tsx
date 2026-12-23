import { useEffect } from 'react'
import { useSettingsStore } from '#/stores/settings-store.ts'
import { applyDesign } from '#/lib/design.ts'
import { applyTheme, watchSystemTheme } from '#/lib/theme.ts'
import { imagePool } from '#/workers/image-pool.ts'

/**
 * Applies persisted settings once the store has rehydrated from localStorage:
 * paints the design and theme, sizes the worker pool, and keeps a `system` theme preference
 * in step with OS changes. Renders nothing.
 */
export function AppInit() {
  const theme = useSettingsStore((s) => s.theme)
  const design = useSettingsStore((s) => s.design)
  const concurrency = useSettingsStore((s) => s.concurrency)

  // Re-apply the design and theme whenever either preference changes (and on
  // first mount, in case the inline no-FOUC script and the rehydrated store
  // disagree). Design goes first: it decides the theme-color values.
  useEffect(() => {
    applyDesign(design)
    applyTheme(theme)
  }, [design, theme])

  // Follow the OS while the preference is `system`.
  useEffect(() => watchSystemTheme(theme, () => applyTheme(theme)), [theme])

  // Size the shared worker pool to the persisted concurrency.
  useEffect(() => {
    imagePool.setSize(concurrency)
  }, [concurrency])

  return null
}
