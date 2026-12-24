import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import ArrowRight from 'lucide-react/icons/arrow-right'
import Cpu from 'lucide-react/icons/cpu'
import Download from 'lucide-react/icons/download'
import Eye from 'lucide-react/icons/eye'
import FileDown from 'lucide-react/icons/file-down'
import FolderOpen from 'lucide-react/icons/folder-open'
import ImageIcon from 'lucide-react/icons/image'
import ImageUpscale from 'lucide-react/icons/image-upscale'
import Maximize2 from 'lucide-react/icons/maximize-2'
import Repeat2 from 'lucide-react/icons/repeat-2'
import Sparkles from 'lucide-react/icons/sparkles'
import { Container } from '#/components/layout/Container.tsx'
import { Dropzone } from '#/components/upload/Dropzone.tsx'
import { SizeBlocks } from '#/components/statistics/SizeBlocks.tsx'
import { useDesign } from '#/hooks/use-design.ts'
import { useImageStore } from '#/stores/image-store.ts'
import { createSeoHead, jsonLdScript, SITE_JSON_LD } from '#/lib/seo.ts'
import { cn } from '#/lib/utils.ts'
import {
  PageTitle,
  SectionHeading,
  SectionLabel,
} from '#/components/common/Typography.tsx'

export const Route = createFileRoute('/')({
  component: Home,
  head: () => {
    const seo = createSeoHead({
      path: '/',
      title: 'Image Compressor, Resizer & Converter | Comprimage',
      description:
        'Compress, resize, upscale, and convert JPG, PNG, WebP, AVIF, and JPEG XL images privately in your browser. No uploads, with fast local processing.',
    })

    return {
      ...seo,
      scripts: [jsonLdScript(SITE_JSON_LD)],
    }
  },
})

// Measured in this app with its default settings, not an estimate.
const EXAMPLE = { original: 1_322_350, output: 245_555 }

// Each tool's icon does what the tool does.
const TOOLS = [
  {
    to: '/resize',
    icon: Maximize2,
    title: 'Resize',
    body: 'Change dimensions and resolution',
    motion:
      'motion-safe:group-hover:scale-72 motion-safe:group-focus-visible:scale-72',
  },
  {
    to: '/upscale',
    icon: ImageUpscale,
    title: 'Upscale',
    body: 'Enlarge up to 4× without AI',
    motion:
      'motion-safe:group-hover:scale-130 motion-safe:group-focus-visible:scale-130',
  },
  {
    to: '/compress',
    icon: FileDown,
    title: 'Compress',
    body: 'Reduce file size with smart options',
    motion:
      'motion-safe:group-hover:scale-y-72 motion-safe:group-focus-visible:scale-y-72',
  },
  {
    to: '/convert',
    icon: Repeat2,
    title: 'Convert',
    body: 'Change format without extra steps',
    motion:
      'motion-safe:group-hover:rotate-180 motion-safe:group-focus-visible:rotate-180',
  },
] as const

const QUALITY_POINTS = [
  {
    icon: Cpu,
    title: 'Modern codecs',
    body: 'MozJPEG, WebP, AVIF, and JPEG XL run through WebAssembly.',
  },
  {
    icon: Sparkles,
    title: 'Smart defaults',
    body: 'Balanced settings get you close before you touch a control.',
  },
  {
    icon: Eye,
    title: 'Preview first',
    body: 'Compare the original and result before you save anything.',
  },
] as const

const OVERVIEW = [
  {
    to: '/compress',
    title: 'Compress images without visible quality loss',
    body: 'Re-encode a photo with MozJPEG, libwebp, libaom, or libjxl and watch the file size fall while the image stays the same on screen. Auto quality searches for the smallest file that still clears a perceptual similarity target, so you get the saving without guessing at a number.',
    cta: 'Compress an image',
  },
  {
    to: '/resize',
    title: 'Resize images while keeping them sharp',
    body: 'Set a width, height, longest edge, or percentage, with aspect ratio locked so nothing stretches. Large reductions run through progressive halving rather than one destructive jump, which is what keeps edges and fine texture from turning to mush.',
    cta: 'Resize an image',
  },
  {
    to: '/upscale',
    title: 'Upscale photos and pixel art without AI',
    body: 'Enlarge an image 2×, 3×, or 4× from the original file. Photos go through a Lanczos filter and pixel art through hqx, so edges stay clean and nothing is invented along the way.',
    cta: 'Upscale an image',
  },
  {
    to: '/convert',
    title: 'Convert between modern image formats',
    body: 'Move images between JPG, PNG, WebP, AVIF, and JPEG XL. AVIF and JPEG XL are encoded through WebAssembly, so they work even in browsers that cannot produce them natively — useful when the format you need is not the one you were given.',
    cta: 'Convert a format',
  },
  {
    to: '/batch',
    title: 'Process a whole folder at once',
    body: 'Apply one set of output options across many images at the same time. A pool of Web Workers encodes them in parallel off the main thread, then packages the finished set into a single ZIP built in the browser.',
    cta: 'Open batch mode',
  },
] as const

const PRIVACY_STEPS = [
  { icon: FolderOpen, title: 'Choose files', body: 'From your device' },
  { icon: Cpu, title: 'Process locally', body: 'Inside your browser' },
  { icon: ImageIcon, title: 'Review results', body: 'Before you export' },
  { icon: Download, title: 'Save', body: 'Back to your device' },
] as const

function Home() {
  const navigate = useNavigate()
  const setSource = useImageStore((s) => s.setSource)
  const design = useDesign()

  return (
    <>
      <Container className="py-10 sm:py-14">
        <section className="grid gap-10 lg:grid-cols-[1.18fr_0.82fr] lg:gap-12">
          <div className="flex min-w-0 flex-col">
            <SectionLabel>Image optimization, locally</SectionLabel>
            <PageTitle className="mt-4">
              Make images lighter. Keep them looking right.
            </PageTitle>
            <p className="text-body-text mt-5 max-w-2xl text-base leading-7">
              Resize, compress, and convert with professional codecs. Everything
              runs locally in your browser, so your files stay on your device.
            </p>
            <Link
              to="/batch"
              className="text-brand mt-6 inline-flex w-fit items-center gap-2 rounded-sm text-sm font-medium terminal:outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              Processing a folder? Open batch mode
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Dropzone
              className="mt-8"
              onImage={(image) => {
                setSource(image)
                // Terminal has always opened Resize, which also shrinks the image.
                navigate({ to: design === 'blocks' ? '/compress' : '/resize' })
              }}
            />
          </div>

          <nav
            aria-label="Choose an image tool"
            className="border-border lg:border-l lg:pl-8 blocks:border-0 blocks:pl-0"
          >
            <SectionLabel className="mb-6">Tools</SectionLabel>
            <div className="divide-y border-y blocks:divide-y-0 blocks:border-y-0">
              {TOOLS.map((tool) => (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className="group flex min-h-28 items-center gap-5 px-2 py-5 transition-colors hover:bg-surface focus-visible:bg-brand-soft sm:px-4 terminal:outline-none blocks:mb-2 blocks:bg-surface blocks:px-5 blocks:hover:bg-surface-raised"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-sm border text-foreground transition-colors group-hover:border-primary group-hover:text-brand blocks:border-transparent blocks:bg-navy blocks:text-white">
                    <tool.icon
                      className={cn(
                        'size-5 motion-safe:transition-transform motion-safe:duration-320 motion-safe:ease-arrive',
                        tool.motion,
                      )}
                      aria-hidden
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="text-foreground block font-semibold">
                      {tool.title}
                    </span>
                    <span className="text-muted-foreground mt-2 block text-xs leading-5">
                      {tool.body}
                    </span>
                  </span>
                  <ArrowRight
                    className="text-muted-foreground ml-auto size-4 shrink-0 transition-transform group-hover:translate-x-1 group-hover:text-brand group-focus-visible:translate-x-1"
                    aria-hidden
                  />
                </Link>
              ))}
            </div>
            {/* The example starts once the page has been seen whole. */}
            <figure className="mt-4 hidden bg-surface [--blocks-wait:600ms] blocks:lg:block">
              <SizeBlocks original={EXAMPLE.original} output={EXAMPLE.output} />
              <figcaption className="text-muted-foreground px-5 pb-5 text-sm">
                One real 3000 × 2000 JPG, saved here as WebP.
              </figcaption>
            </figure>
          </nav>
        </section>
      </Container>

      <div className="border-y blocks:border-y-0 blocks:bg-surface">
        <Container className="grid gap-10 py-10 lg:grid-cols-2 lg:gap-0">
          <section className="lg:border-border lg:border-r lg:pr-10">
            <SectionLabel as="h2">Built for visible quality</SectionLabel>
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {QUALITY_POINTS.map(({ icon: Icon, title, body }) => (
                <article key={title} className="flex flex-col gap-3">
                  <Icon className="text-foreground size-5" aria-hidden />
                  <h3 className="text-foreground text-sm font-semibold">
                    {title}
                  </h3>
                  <p className="text-muted-foreground text-xs leading-5">
                    {body}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="lg:pl-10">
            <SectionLabel as="h2">Private by design</SectionLabel>
            <ol className="mt-6 grid gap-5 sm:grid-cols-4">
              {PRIVACY_STEPS.map(({ icon: Icon, title, body }, index) => (
                <li key={title} className="relative flex gap-3 sm:flex-col">
                  <span className="border-border text-foreground flex size-10 shrink-0 items-center justify-center rounded-sm border">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <div className="text-foreground flex items-center gap-2 text-xs font-semibold">
                      <span className="text-brand">{index + 1}</span> {title}
                    </div>
                    <p className="text-muted-foreground mt-1 text-xs leading-5">
                      {body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <Link
              to="/about"
              className="text-brand mt-7 inline-flex items-center gap-2 text-xs font-semibold hover:underline"
            >
              How local processing works
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </section>
        </Container>
      </div>

      <Container className="py-12 sm:py-16">
        <SectionLabel>What you can do here</SectionLabel>
        <SectionHeading className="mt-4">
          A complete image toolkit that never uploads anything
        </SectionHeading>
        <p className="text-body-text mt-3 max-w-2xl leading-7">
          Most online image tools work by sending your files to a server you
          have no visibility into. Comprimage does the same work with
          WebAssembly codecs running inside your own browser tab, which means
          there is no upload wait, no queue, no account, and nothing left behind
          to delete afterwards.
        </p>
        <div className="mt-8 grid max-w-4xl gap-8 sm:grid-cols-2 blocks:max-w-none blocks:xl:grid-cols-5">
          {OVERVIEW.map(({ to, title, body, cta }) => (
            <article key={to}>
              <h3 className="text-foreground font-semibold">{title}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                {body}
              </p>
              <Link
                to={to}
                className="text-brand mt-3 inline-flex items-center gap-2 text-xs font-semibold hover:underline"
              >
                {cta}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </Container>
    </>
  )
}
