import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import RotateCcw from 'lucide-react/icons/rotate-ccw'
import {
  DEFAULT_SETTINGS,
  FALLBACK_CONCURRENCY,
  maxConcurrency,
} from '#/lib/settings.ts'
import { DESIGNS } from '#/lib/design.ts'
import { useSettingsStore } from '#/stores/settings-store.ts'
import { Container } from '#/components/layout/Container.tsx'
import { BracketLabel } from '#/components/layout/BracketLabel.tsx'
import { PageIntro } from '#/components/layout/PageIntro.tsx'
import { DesignSelect } from '#/components/controls/DesignSelect.tsx'
import { FormatSelect } from '#/components/controls/FormatSelect.tsx'
import { Button } from '#/components/ui/button.tsx'
import { Slider } from '#/components/ui/slider.tsx'
import { Switch } from '#/components/ui/switch.tsx'
import { createSeoHead } from '#/lib/seo.ts'

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
  head: () =>
    createSeoHead({
      path: '/settings',
      title: 'Settings | Comprimage',
      description:
        'Manage Comprimage’s processing concurrency, output format, quality, and resize defaults on this device.',
      noIndex: true,
    }),
})

function SettingSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="border-border border-b last:border-b-0">
      <h2 className="terminal-label border-border border-b px-4 py-3">
        <BracketLabel>{title}</BracketLabel>
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

function SettingRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="border-border flex min-h-14 flex-col gap-3 border-b px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-foreground text-sm">{label}</span>
      <div className="w-full sm:w-[min(520px,60%)]">{children}</div>
    </div>
  )
}

function SettingsPage() {
  const storedDesign = useSettingsStore((s) => s.design)
  const setDesign = useSettingsStore((s) => s.setDesign)
  const storedConcurrency = useSettingsStore((s) => s.concurrency)
  const setConcurrency = useSettingsStore((s) => s.setConcurrency)
  const storedFormat = useSettingsStore((s) => s.defaultFormat)
  const setDefaultFormat = useSettingsStore((s) => s.setDefaultFormat)
  const storedQuality = useSettingsStore((s) => s.defaultQuality)
  const setDefaultQuality = useSettingsStore((s) => s.setDefaultQuality)
  const storedPreventUpscale = useSettingsStore((s) => s.preventUpscale)
  const setPreventUpscale = useSettingsStore((s) => s.setPreventUpscale)
  const reset = useSettingsStore((s) => s.reset)

  // Defer hardware concurrency and persisted localStorage values until after
  // hydration so the initial client render matches prerendered HTML cleanly.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])

  const design = hydrated ? storedDesign : DEFAULT_SETTINGS.design
  const maxWorkers = hydrated ? maxConcurrency() : FALLBACK_CONCURRENCY
  const concurrency = hydrated ? storedConcurrency : FALLBACK_CONCURRENCY
  const defaultFormat = hydrated ? storedFormat : DEFAULT_SETTINGS.defaultFormat
  const defaultQuality = hydrated
    ? storedQuality
    : DEFAULT_SETTINGS.defaultQuality
  const preventUpscale = hydrated
    ? storedPreventUpscale
    : DEFAULT_SETTINGS.preventUpscale

  return (
    <Container className="py-7 sm:py-9">
      <PageIntro
        title="Settings"
        command="comprimage config"
        description="Choose how Comprimage behaves on this device."
        className="mb-6"
      />

      <div className="border-border overflow-hidden border blocks:bg-surface">
        {/* One design is not a choice; the picker appears with the second. */}
        {DESIGNS.length > 1 && (
          <SettingSection title="appearance">
            <SettingRow label="Design">
              <DesignSelect value={design} onChange={setDesign} />
            </SettingRow>
          </SettingSection>
        )}

        <SettingSection title="performance">
          <SettingRow label="Parallel workers">
            <div className="flex items-center gap-4">
              <output
                htmlFor="concurrency"
                className="mono text-muted-foreground w-16 shrink-0 text-xs"
              >
                {concurrency} of {maxWorkers}
              </output>
              <Slider
                id="concurrency"
                min={1}
                max={maxWorkers}
                step={1}
                value={[concurrency]}
                onValueChange={([v]) => setConcurrency(v)}
                aria-label="Parallel workers"
              />
              <span className="mono text-muted-foreground text-xs">
                {maxWorkers}
              </span>
            </div>
          </SettingRow>
        </SettingSection>

        <SettingSection title="new image defaults">
          <SettingRow label="Default output format">
            <FormatSelect
              value={defaultFormat}
              onChange={setDefaultFormat}
              hideLabel
              label="Default output format"
              id="default-format"
            />
          </SettingRow>
          <SettingRow label="Quality">
            <div className="flex items-center gap-4">
              <Slider
                min={5}
                max={100}
                value={[Math.round(defaultQuality * 100)]}
                onValueChange={([value]) => setDefaultQuality(value / 100)}
                aria-label="Default quality"
              />
              <output className="mono text-muted-foreground w-12 text-right text-xs">
                {Math.round(defaultQuality * 100)}%
              </output>
            </div>
          </SettingRow>
          <SettingRow label="Prevent upscaling">
            <div className="flex justify-end">
              <Switch
                checked={preventUpscale}
                onCheckedChange={setPreventUpscale}
                aria-label="Prevent upscaling by default"
              />
            </div>
          </SettingRow>
        </SettingSection>
      </div>

      <div className="mt-4">
        <Button variant="ghost" onClick={reset}>
          <RotateCcw data-icon="inline-start" />
          Reset all preferences
        </Button>
      </div>
    </Container>
  )
}
