import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import type { EncodeOptions, ResizeOptions } from '#/types/image.ts'
import type { ProcessOptions } from '#/lib/process.ts'
import { applyPreset } from '#/lib/quality-presets.ts'
import { applyUpscalePreset, fitUpscale } from '#/lib/upscale-presets.ts'
import { useDesign } from '#/hooks/use-design.ts'
import { useImageStore } from '#/stores/image-store.ts'
import { useSettingsStore } from '#/stores/settings-store.ts'
import { ToolWorkspace } from '#/components/ToolWorkspace.tsx'
import { OutputControls } from '#/components/controls/OutputControls.tsx'
import { UpscaleControls } from '#/components/controls/UpscaleControls.tsx'
import { ToolGuide } from '#/components/layout/ToolGuide.tsx'
import { createSeoHead } from '#/lib/seo.ts'
import { SectionLabel } from '#/components/common/Typography.tsx'

const STEPS = [
  {
    title: 'Add the best copy you have',
    body: 'Upscaling works from the file you add, so start with the original rather than one saved from a chat app or social network. JPG, PNG, WebP, AVIF, and GIF are accepted, up to 50 MiB.',
  },
  {
    title: 'Pick a size and an image type',
    body: 'Choose 2×, 3×, or 4×. Then choose Photo for anything from a camera, or Pixel art for sprites, icons, and other small hard-edged graphics.',
  },
  {
    title: 'Compare, then download',
    body: 'Check the enlarged image against the original, choose a format, and save it. Every change starts again from your original file, so quality never degrades as you try options.',
  },
]

const NOTES = [
  {
    title: 'Photo uses Lanczos',
    body: 'Lanczos works out each new pixel from the 36 original pixels around it. That keeps edges crisper than the simple smoothing most viewers use when you zoom in.',
  },
  {
    title: 'Pixel art uses hqx',
    body: 'hqx recognises the staircase edges in low-resolution graphics and redraws them as clean lines and curves. On photos it looks painted, so keep it for sprites and icons.',
  },
  {
    title: 'Choosing a format',
    body: 'Quality starts at Best here. For no loss at all, save as PNG, or turn on Lossless for WebP, AVIF, or JPEG XL under the output options. Those files are larger.',
  },
  {
    title: 'What upscaling cannot do',
    body: 'It cannot recover detail that was never captured. Blur, noise, and JPEG blocks in the original are enlarged along with everything else.',
  },
]

export const Route = createFileRoute('/upscale')({
  component: UpscalePage,
  head: () =>
    createSeoHead({
      path: '/upscale',
      title: 'Upscale Images Without AI, Privately | Comprimage',
      description:
        'Enlarge photos and pixel art 2×, 3×, or 4× in your browser. No AI and no invented detail, and your files never leave your device.',
      breadcrumb: 'Upscale images',
    }),
})

function UpscalePage() {
  const settings = useSettingsStore.getState()
  const design = useDesign()
  const source = useImageStore((s) => s.source)
  const [upscale, setUpscale] = useState<ResizeOptions>(() =>
    applyUpscalePreset(
      {
        mode: 'percentage',
        value: 100,
        keepAspectRatio: true,
        preventUpscaling: false,
        upscaleStyle: 'photo',
      },
      '2',
    ),
  )
  // People enlarging an image want to keep detail, so start above the default.
  const [encode, setEncode] = useState<EncodeOptions>(() =>
    applyPreset(
      { format: settings.defaultFormat, quality: settings.defaultQuality },
      'best',
    ),
  )

  // Derived, so a chosen 4× comes back when a smaller image is added.
  const resize = source ? fitUpscale(source, upscale) : upscale
  const options: ProcessOptions = { resize, encode }

  return (
    <ToolWorkspace
      title="Upscale images"
      description="Enlarge photos and pixel art up to 4×, working from your original file. No AI, so nothing is made up."
      options={options}
      controls={
        <div className="grid gap-5">
          <SectionLabel>Upscale</SectionLabel>
          {source && (
            <UpscaleControls
              source={source}
              options={resize}
              onChange={setUpscale}
              design={design}
            />
          )}
          <div className="border-border border-t" />
          <SectionLabel>Output</SectionLabel>
          <OutputControls design={design} value={encode} onChange={setEncode} />
        </div>
      }
      guide={
        <ToolGuide
          heading="How to upscale an image without AI"
          intro="Upscaling adds pixels so an image can be shown or printed larger. AI tools guess at what those pixels should be. Comprimage calculates them from the pixels you already have, on your own device."
          steps={STEPS}
          notes={NOTES}
        />
      }
    />
  )
}
