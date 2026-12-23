import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const routes = [
  '/',
  '/resize',
  '/upscale',
  '/compress',
  '/convert',
  '/batch',
  '/about',
  '/settings',
]

const config = defineConfig(({ command, isPreview }) => ({
  resolve: { tsconfigPaths: true },
  // The @jsquash codecs resolve their `.wasm` binaries via `import.meta.url`.
  // esbuild's dep pre-bundling rewrites that and breaks the lookup, so exclude
  // them — each codec is dynamically imported and its wasm emitted as an asset.
  optimizeDeps: {
    exclude: [
      '@jsquash/jpeg',
      '@jsquash/png',
      '@jsquash/oxipng',
      '@jsquash/webp',
      '@jsquash/avif',
      '@jsquash/jxl',
      '@jsquash/resize',
    ],
  },
  plugins: [
    devtools(),
    tailwindcss(),
    // Nitro prerenders (below); Start only needs the page list for the sitemap.
    tanstackStart({
      prerender: { enabled: false },
      pages: routes.map((path) => ({
        path,
        sitemap: { exclude: path === '/settings' },
      })),
      sitemap: {
        enabled: true,
        host: 'https://comprimage.my.id',
      },
    }),
    ...(command === 'build' || isPreview
      ? [
          nitro({
            preset: 'static',
            prerender: { routes, crawlLinks: false, failOnError: true },
          }),
        ]
      : []),
    viteReact(),
  ],
}))

export default config
