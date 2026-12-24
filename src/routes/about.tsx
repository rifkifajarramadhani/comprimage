import { createFileRoute, Link } from '@tanstack/react-router'
import ArrowRight from 'lucide-react/icons/arrow-right'
import type { ReactNode } from 'react'
import { CTA } from '#/components/common/action.ts'
import { Container } from '#/components/layout/Container.tsx'
import { PageIntro } from '#/components/layout/PageIntro.tsx'
import {
  MAX_BATCH_IMAGES,
  MAX_BATCH_PIXELS,
  MAX_FILE_BYTES,
  MAX_IMAGE_PIXELS,
} from '#/lib/image-limits.ts'
import { createSeoHead } from '#/lib/seo.ts'
import { cn } from '#/lib/utils.ts'

export const Route = createFileRoute('/about')({
  component: AboutPage,
  head: () =>
    createSeoHead({
      path: '/about',
      title: 'How Comprimage Processes Images Privately | Comprimage',
      description:
        'Learn how Comprimage opens, resizes, and saves images inside your browser, which format to choose, and what stays on your device.',
      breadcrumb: 'About',
    }),
})

const STEPS = [
  {
    title: 'Open',
    body: 'Your browser reads the file straight from your device and turns it into pixels.',
  },
  {
    title: 'Resize, if you ask for it',
    body: 'Large reductions happen in several smaller steps, which protects edges and fine texture. Enlarging uses Lanczos for photos and hqx for pixel art. Neither one invents detail.',
  },
  {
    title: 'Save in the new format',
    body: 'The encoder runs in the background, so the page stays responsive. Auto quality tries several settings and keeps the smallest file that still looks close to the original.',
  },
  {
    title: 'Compare before you download',
    body: 'The original and the result sit side by side with their exact sizes. Nothing is saved until you choose to download it.',
  },
] as const

const FORMATS = [
  {
    name: 'WebP',
    codec: 'libwebp',
    use: 'A good default for the web. Small files, transparency, and wide support.',
  },
  {
    name: 'JPG',
    codec: 'MozJPEG',
    use: 'Photos that have to open everywhere. It has no transparency.',
  },
  {
    name: 'PNG',
    codec: 'OxiPNG',
    use: 'Screenshots, logos, and graphics where every pixel must stay the same.',
  },
  {
    name: 'AVIF',
    codec: 'libaom',
    use: 'Often the smallest photo, with transparency. It takes longer to save.',
  },
  {
    name: 'JPEG XL',
    codec: 'libjxl',
    use: 'High-quality photos, when the apps you use can open it.',
  },
] as const

const PRIVACY = [
  {
    title: 'Your images are never uploaded',
    body: 'There is no upload service behind this site. Opening, resizing, and saving all happen in your browser.',
  },
  {
    title: 'Closing the tab clears them',
    body: 'Images are held in memory while you work. Only your preferences, such as theme and default format, are remembered on this device.',
  },
  {
    title: 'Photo metadata is left behind',
    body: 'Results are built from pixels alone, so camera details and location tags are not copied into the new file. Keep the original if you need them.',
  },
] as const

const megapixels = (pixels: number) => `${pixels / 1_000_000} MP`

const LIMITS = [
  { label: 'File size', value: `${MAX_FILE_BYTES / 1024 ** 2} MiB` },
  { label: 'Image size', value: megapixels(MAX_IMAGE_PIXELS) },
  { label: 'Images in a batch', value: String(MAX_BATCH_IMAGES) },
  { label: 'Batch total', value: megapixels(MAX_BATCH_PIXELS) },
] as const

const TEXT_LINK =
  'text-brand inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 hover:decoration-2 terminal:focus-visible:outline-2 terminal:focus-visible:outline-offset-4 terminal:focus-visible:outline-ring'

/** A titled row: heading on the left, content beside it on wide screens. */
function Section({
  title,
  intro,
  children,
}: {
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <section className="border-border grid gap-6 border-t py-10 sm:py-12 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-16">
      <div>
        <h2 className="text-foreground text-2xl font-bold tracking-[-0.03em]">
          {title}
        </h2>
        <p className="text-muted-foreground mt-3 max-w-prose text-sm leading-6">
          {intro}
        </p>
      </div>
      <div className="min-w-0 max-w-3xl">{children}</div>
    </section>
  )
}

function AboutPage() {
  return (
    <Container className="py-12 sm:py-16 terminal:animate-page-arrive">
      <PageIntro
        title="Small files, without the mush"
        description="Comprimage makes images smaller, larger, or a different format without sending them anywhere. Here is what it does to your file, and what it leaves alone."
        className="max-w-3xl"
      />
      <div className="mt-7 mb-12 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mb-16">
        <Link
          to="/compress"
          className={cn(
            CTA,
            'h-11 px-5 hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring terminal:outline-none',
          )}
        >
          Compress an image
          <ArrowRight className="size-4" aria-hidden />
        </Link>
        <Link to="/faq" className={TEXT_LINK}>
          Read the FAQ
        </Link>
      </div>

      <Section
        title="From file to result"
        intro="What happens when you work on an image, in order."
      >
        <ol className="divide-border divide-y">
          {STEPS.map(({ title, body }, index) => (
            <li
              key={title}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 py-6 first:pt-0 last:pb-0"
            >
              <span
                className="border-border text-brand font-mono tabular-nums flex size-10 items-center justify-center rounded-sm border text-sm font-semibold"
                aria-hidden
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-foreground font-semibold">{title}</h3>
                <p className="text-body-text mt-1 text-sm leading-6">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        title="Choosing a format"
        intro="Each format has its own encoder, shown under its name. All of them except JPG can also save without losing any quality."
      >
        <table className="w-full text-left text-sm leading-6">
          <thead className="sr-only">
            <tr>
              <th scope="col">Format and encoder</th>
              <th scope="col">Best for</th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {FORMATS.map(({ name, codec, use }) => (
              <tr key={name} className="align-top">
                <th
                  scope="row"
                  className="text-foreground w-28 py-4 pr-4 font-semibold sm:w-44"
                >
                  {name}
                  <span className="text-muted-foreground font-mono tabular-nums block text-xs font-normal">
                    {codec}
                  </span>
                </th>
                <td className="text-body-text py-4">{use}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Link to="/convert" className={`${TEXT_LINK} mt-4`}>
          Convert an image
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Section>

      <Section
        title="What stays private"
        intro="The page has to load before you can use it. After that, your images stay on this device."
      >
        <ul className="flex flex-col gap-7">
          {PRIVACY.map(({ title, body }) => (
            <li key={title}>
              <h3 className="text-foreground font-semibold">{title}</h3>
              <p className="text-body-text mt-1 text-sm leading-6">{body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Limits"
        intro="Your device does the work, so these keep it from running out of memory."
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
          {LIMITS.map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-muted-foreground text-sm">{label}</dt>
              <dd className="text-foreground font-mono tabular-nums text-xl font-semibold">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </Section>
    </Container>
  )
}
