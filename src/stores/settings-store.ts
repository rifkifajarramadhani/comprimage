import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppSettings, ThemePreference } from '#/lib/settings.ts'
import type { DesignPreference } from '#/lib/design.ts'
import type { OutputFormat } from '#/types/image.ts'
import {
  DEFAULT_SETTINGS,
  clampConcurrency,
  clampQuality,
  isOutputFormat,
  isThemePreference,
  maxConcurrency,
  sanitizeSettings,
} from '#/lib/settings.ts'
import {
  applyDesign,
  cacheDesignPreference,
  isDesignPreference,
} from '#/lib/design.ts'
import { applyTheme, cacheThemePreference } from '#/lib/theme.ts'
import { imagePool } from '#/workers/image-pool.ts'

/**
 * Persisted user preferences: theme, design, worker concurrency, and the defaults that
 * seed the tool controls. Mutations also drive their side effects — theme
 * changes re-paint the document, concurrency changes resize the shared worker
 * pool — so both the single-tool and batch flows stay in sync automatically.
 *
 * Follows the selector-per-field consumption style of stores/image-store.ts.
 */
interface SettingsStore extends AppSettings {
  setTheme: (theme: ThemePreference) => void
  setDesign: (design: DesignPreference) => void
  setConcurrency: (concurrency: number) => void
  setDefaultFormat: (format: OutputFormat) => void
  setDefaultQuality: (quality: number) => void
  setPreventUpscale: (preventUpscale: boolean) => void
  reset: () => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SETTINGS,
      setTheme: (theme) => {
        const safeTheme = isThemePreference(theme)
          ? theme
          : DEFAULT_SETTINGS.theme
        applyTheme(safeTheme)
        cacheThemePreference(safeTheme)
        set({ theme: safeTheme })
      },
      setDesign: (design) => {
        if (!isDesignPreference(design)) return
        applyDesign(design)
        // Each design has its own browser-chrome colour.
        applyTheme(get().theme)
        cacheDesignPreference(design)
        set({ design })
      },
      setConcurrency: (concurrency) => {
        const clamped = clampConcurrency(concurrency, maxConcurrency())
        imagePool.setSize(clamped)
        set({ concurrency: clamped })
      },
      setDefaultFormat: (defaultFormat) => {
        if (!isOutputFormat(defaultFormat)) return
        set({ defaultFormat })
      },
      setDefaultQuality: (defaultQuality) =>
        set({ defaultQuality: clampQuality(defaultQuality) }),
      setPreventUpscale: (preventUpscale) =>
        set({ preventUpscale: Boolean(preventUpscale) }),
      reset: () => {
        applyDesign(DEFAULT_SETTINGS.design)
        cacheDesignPreference(DEFAULT_SETTINGS.design)
        applyTheme(DEFAULT_SETTINGS.theme)
        cacheThemePreference(DEFAULT_SETTINGS.theme)
        imagePool.setSize(DEFAULT_SETTINGS.concurrency)
        set({ ...DEFAULT_SETTINGS })
      },
    }),
    {
      name: 'comprimage-settings',
      // Only persist the data, not the action functions.
      partialize: (s) => ({
        theme: s.theme,
        design: s.design,
        concurrency: s.concurrency,
        defaultFormat: s.defaultFormat,
        defaultQuality: s.defaultQuality,
        preventUpscale: s.preventUpscale,
      }),
      // Validate persisted localStorage state before merging into the store.
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...sanitizeSettings(persistedState, maxConcurrency()),
      }),
    },
  ),
)
