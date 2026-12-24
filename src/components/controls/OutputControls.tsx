import ChevronDown from 'lucide-react/icons/chevron-down'
import type { EncodeOptions, OutputFormat } from '#/types/image.ts'
import { FORMATS } from '#/lib/convert.ts'
import type { DesignId } from '#/lib/design.ts'
import { supportsWasmEncode } from '#/lib/encode.ts'
import {
  applyPreset,
  describeQuality,
  QUALITY_PRESETS,
} from '#/lib/quality-presets.ts'
import { ChoiceGroup } from '#/components/controls/ChoiceGroup.tsx'
import { CompressControls } from '#/components/controls/CompressControls.tsx'
import { FormatSelect } from '#/components/controls/FormatSelect.tsx'

// Most-used first. Each format keeps one colour (see blocks.css).
const FORMAT_ORDER: Array<{ format: OutputFormat; color: string }> = [
  { format: 'image/webp', color: 'var(--format-webp)' },
  { format: 'image/avif', color: 'var(--format-avif)' },
  { format: 'image/jpeg', color: 'var(--format-jpeg)' },
  { format: 'image/png', color: 'var(--format-png)' },
  { format: 'image/jxl', color: 'var(--format-jxl)' },
]

/** Format and quality. Blocks leads with choices and folds the fine controls. */
export function OutputControls({
  value,
  onChange,
  label,
  choiceLabel = 'Save as',
  design,
  extraOptions,
}: {
  value: EncodeOptions
  onChange: (next: EncodeOptions) => void
  /** Name of the format select in Terminal. */
  label?: string
  /** Name of the format choices in Blocks. */
  choiceLabel?: string
  design: DesignId
  /** Rarely changed settings to fold in with the fine controls. */
  extraOptions?: React.ReactNode
}) {
  const setFormat = (format: OutputFormat) => onChange({ ...value, format })

  if (design !== 'blocks') {
    return (
      <>
        {extraOptions}
        <FormatSelect value={value.format} onChange={setFormat} label={label} />
        <CompressControls value={value} onChange={onChange} />
      </>
    )
  }

  const wasm = supportsWasmEncode()
  const formats = FORMAT_ORDER.flatMap(({ format, color }) => {
    const meta = FORMATS.find((candidate) => candidate.format === format)
    if (!meta || (meta.requiresWasm && !wasm)) return []
    return [{ value: format, label: meta.label, color }]
  })
  const quality = describeQuality(value)

  return (
    <>
      <ChoiceGroup
        label={choiceLabel}
        options={formats}
        value={value.format}
        onChange={setFormat}
      />
      <ChoiceGroup
        joined
        label="Quality"
        options={QUALITY_PRESETS.map((preset) => ({
          value: preset.value,
          label: preset.label,
          disabled: !quality.applies,
        }))}
        value={quality.preset}
        onChange={(preset) => onChange(applyPreset(value, preset))}
        hint={quality.hint}
      />
      <details className="group/more">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
          More options
          <ChevronDown
            className="size-5 transition-[rotate] duration-(--motion-standard) ease-arrive group-open/more:rotate-180"
            aria-hidden
          />
        </summary>
        {/* Nothing below it moves on wide screens, so the contents alone arrive. */}
        <div className="grid gap-5 pt-3 motion-safe:group-open/more:animate-options-open">
          {extraOptions}
          <CompressControls value={value} onChange={onChange} />
        </div>
      </details>
    </>
  )
}
