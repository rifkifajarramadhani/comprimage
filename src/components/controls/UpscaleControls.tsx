import type { ResizeOptions, UpscaleStyle } from '#/types/image.ts'
import type { DesignId } from '#/lib/design.ts'
import type { Dimensions } from '#/lib/resize.ts'
import {
  activeUpscalePreset,
  applyUpscalePreset,
  enlarges,
  presetFits,
  UPSCALE_PRESETS,
  UPSCALE_STYLES,
} from '#/lib/upscale-presets.ts'
import { ChoiceGroup } from '#/components/controls/ChoiceGroup.tsx'
import { Button } from '#/components/ui/button.tsx'
import { Label } from '#/components/ui/label.tsx'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select.tsx'

/** One-press enlargements, and what kind of image is being enlarged. */
export function UpscaleControls({
  source,
  options,
  onChange,
  design,
}: {
  source: Dimensions
  options: ResizeOptions
  onChange: (next: ResizeOptions) => void
  design: DesignId
}) {
  const active = activeUpscalePreset(options)
  const presets = UPSCALE_PRESETS.map((preset) => ({
    ...preset,
    disabled: !presetFits(source, preset.value),
  }))
  const hint = presets.every((preset) => preset.disabled)
    ? 'This image is too large to enlarge. Results are limited to 25 megapixels.'
    : presets.some((preset) => preset.disabled)
      ? 'Larger sizes would exceed the 25 megapixel limit.'
      : undefined
  const style = options.upscaleStyle ?? 'photo'
  const setStyle = (upscaleStyle: UpscaleStyle) =>
    onChange({ ...options, upscaleStyle })
  const showStyle = enlarges(source, options)

  if (design === 'blocks') {
    return (
      <>
        <ChoiceGroup
          joined
          label="Enlarge"
          options={presets}
          value={active}
          onChange={(preset) => onChange(applyUpscalePreset(options, preset))}
          hint={hint}
        />
        {showStyle && (
          <ChoiceGroup
            joined
            label="Image type"
            options={UPSCALE_STYLES}
            value={style}
            onChange={setStyle}
          />
        )}
      </>
    )
  }

  return (
    <>
      <fieldset aria-describedby={hint ? 'upscale-hint' : undefined}>
        <legend className="mb-2 text-sm font-semibold">Enlarge</legend>
        <div className="grid grid-cols-3 gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.value}
              type="button"
              variant={active === preset.value ? 'default' : 'outline'}
              aria-pressed={active === preset.value}
              disabled={preset.disabled}
              onClick={() =>
                onChange(applyUpscalePreset(options, preset.value))
              }
            >
              {preset.label}
            </Button>
          ))}
        </div>
        {hint && (
          <p id="upscale-hint" className="text-muted-foreground mt-2 text-xs">
            {hint}
          </p>
        )}
      </fieldset>
      {showStyle && (
        <div className="grid gap-2">
          <Label htmlFor="upscale-style">Image type</Label>
          <Select
            value={style}
            onValueChange={(value) => setStyle(value as UpscaleStyle)}
          >
            <SelectTrigger id="upscale-style" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {UPSCALE_STYLES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  )
}
