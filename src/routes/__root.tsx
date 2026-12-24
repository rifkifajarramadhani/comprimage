import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import ArrowLeft from 'lucide-react/icons/arrow-left'
import ImageOff from 'lucide-react/icons/image-off'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import { Container } from '../components/layout/Container.tsx'
import { SiteHeader } from '../components/layout/SiteHeader.tsx'
import { SiteFooter } from '../components/layout/SiteFooter.tsx'
import { AppInit } from '../components/AppInit.tsx'
import {
  PageDescription,
  PageTitle,
  SectionLabel,
} from '../components/common/Typography.tsx'

import {
  DEFAULT_DESIGN,
  DESIGN_ATTR,
  DESIGN_STORAGE_KEY,
  DESIGNS,
} from '../lib/design.ts'
import { THEME_PREF_ATTR, THEME_STORAGE_KEY } from '../lib/theme.ts'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      // theme-color is not declared here: the router's head merge dedupes meta
      // by `name`, which would drop one of the two media variants. They are
      // rendered directly into <head> in RootDocument instead.
      {
        name: 'description',
        content:
          'Fast, privacy-first, 100% client-side image toolkit — resize, compress, and convert with modern codecs (MozJPEG, WebP, AVIF, JPEG XL) for strong compression at minimal quality loss, without uploading anything.',
      },
      { title: 'Comprimage — Image Toolkit' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      {
        rel: 'icon',
        href: '/comprimage-mark.svg',
        type: 'image/svg+xml',
        sizes: 'any',
      },
      {
        rel: 'icon',
        href: '/favicon.ico',
        type: 'image/x-icon',
        sizes: '16x16 32x32 48x48 64x64',
      },
      {
        rel: 'apple-touch-icon',
        href: '/apple-touch-icon.png',
        type: 'image/png',
        sizes: '180x180',
      },
      { rel: 'manifest', href: '/site.webmanifest' },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
})

function NotFoundPage() {
  return (
    <Container className="py-16 sm:py-24">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="border-border text-muted-foreground flex size-14 items-center justify-center rounded-sm border">
          <ImageOff className="size-7" aria-hidden />
        </span>
        <SectionLabel className="mt-6">Error 404</SectionLabel>
        <PageTitle className="mt-4">Page not found</PageTitle>
        <PageDescription className="mt-4">
          That URL doesn&apos;t match anything here. Check the address or head
          back to the home page.
        </PageDescription>
        <Link
          to="/"
          data-slot="cta"
          className="border-primary text-brand hover:bg-brand-soft mt-8 inline-flex h-11 items-center gap-2 rounded-sm border px-5 text-sm font-semibold"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to home
        </Link>
      </div>
    </Container>
  )
}

/** `{ id: [light, dark] }` theme colours, inlined into the script below. */
const DESIGN_COLORS = Object.fromEntries(
  DESIGNS.map(({ id, themeColor }) => [
    id,
    [themeColor.light, themeColor.dark],
  ]),
)

const DEFAULT_THEME_COLOR = (
  DESIGNS.find((design) => design.id === DEFAULT_DESIGN) ?? DESIGNS[0]
).themeColor

// Runs before first paint: resolve the persisted design and theme (mirrored to
// standalone keys by the settings store) and set them on <html> so neither
// flashes on reload. It also records the raw theme preference in
// `data-theme-pref`, which is what marks the active segment of the header theme
// switch in CSS — so that segment is right on the first frame too, without
// waiting for hydration. Kept dependency-free — it can't import modules.
const NO_FOUC_SCRIPT = `(function(){try{var r=document.documentElement;var C=${JSON.stringify(DESIGN_COLORS)};var g=localStorage.getItem('${DESIGN_STORAGE_KEY}');if(!Object.hasOwn(C,g))g=(window.__COMPRIMAGE_SITE__||{}).design;if(!Object.hasOwn(C,g))g='${DEFAULT_DESIGN}';r.setAttribute('${DESIGN_ATTR}',g);var p=localStorage.getItem('${THEME_STORAGE_KEY}');if(p!=='light'&&p!=='dark')p='system';var d=p==='dark'||(p!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var c=r.classList;c.remove('light','dark');c.add(d?'dark':'light');r.setAttribute('${THEME_PREF_ATTR}',p);var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){m[i].removeAttribute('media');m[i].setAttribute('content',C[g][d?1:0]);}}catch(e){}})();`

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-design={DEFAULT_DESIGN} suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Both registers are declared so the static HTML is already correct
            for either OS setting; the script below then collapses them to the
            user's explicit preference before first paint. */}
        <meta
          name="theme-color"
          content={DEFAULT_THEME_COLOR.light}
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content={DEFAULT_THEME_COLOR.dark}
          media="(prefers-color-scheme: dark)"
        />
        {/* Site-wide defaults, editable on the server without a deploy. It
            must block, so the script below can read it before first paint. */}
        <script src="/site-config.js" />
        <script dangerouslySetInnerHTML={{ __html: NO_FOUC_SCRIPT }} />
      </head>
      <body className="overflow-x-hidden bg-background font-sans text-[15px] text-foreground antialiased selection:bg-brand-soft selection:text-ink blocks:text-[1.0625rem] blocks:tabular-nums blocks:accent-brand blocks:caret-brand blocks:selection:bg-signal blocks:selection:text-signal-ink">
        <AppInit />
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
        {import.meta.env.DEV && (
          <TanStackDevtools
            config={{ position: 'bottom-right' }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        )}
        <Scripts />
      </body>
    </html>
  )
}
