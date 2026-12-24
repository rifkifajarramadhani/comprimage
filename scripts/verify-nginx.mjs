import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'

const origin = process.env.NGINX_ORIGIN ?? 'http://127.0.0.1:8088'
const assets = await readdir(
  process.env.NGINX_ASSETS_DIR ?? '.output/public/assets',
)
const cases = [
  ['/healthz', 200, 'text/plain'],
  ...[
    '',
    'resize',
    'upscale',
    'compress',
    'convert',
    'batch',
    'faq',
    'about',
    'settings',
  ].map((route) => [`/${route}`, 200, 'text/html']),
  ['/resize/', 308, 'text/html'],
  ['/upscale/', 308, 'text/html'],
  ['/favicon.ico', 200, 'image/x-icon'],
  ['/site-config.js', 200, 'application/javascript'],
  ['/site.webmanifest', 200, 'application/manifest+json'],
  ['/missing-page', 404, 'text/html'],
  ['/missing.js', 404, 'text/plain'],
  ['/assets/missing.wasm', 404, 'text/plain'],
  ['/missing.html', 404, 'text/html'],
  ...['js', 'css', 'wasm', 'woff2'].map((extension) => [
    `/assets/${assets.find((name) => name.endsWith(`.${extension}`))}`,
    200,
    {
      js: 'application/javascript',
      css: 'text/css',
      wasm: 'application/wasm',
      woff2: 'font/woff2',
    }[extension],
  ]),
]
for (const [path, status, type] of cases) {
  const response = await fetch(`${origin}${path}`, { redirect: 'manual' })
  assert.equal(response.status, status, path)
  assert.ok(
    response.headers.get('content-type')?.includes(type),
    `${path}: MIME`,
  )
  assert.ok(
    !response.headers.get('server')?.includes('/'),
    `${path}: Server header exposes version`,
  )
  if (process.env.CSP_HEADER) {
    for (const [name, value] of [
      [process.env.CSP_HEADER, "frame-ancestors 'none'"],
      [process.env.CSP_HEADER, "manifest-src 'self'"],
      ['x-frame-options', 'DENY'],
      ['x-content-type-options', 'nosniff'],
      ['referrer-policy', 'strict-origin-when-cross-origin'],
      ['cross-origin-opener-policy', 'same-origin'],
      ['cross-origin-embedder-policy', 'require-corp'],
      ['cross-origin-resource-policy', 'same-origin'],
      ['permissions-policy', 'camera=()'],
      ['x-permitted-cross-domain-policies', 'none'],
    ])
      assert.ok(response.headers.get(name)?.includes(value), `${path}: ${name}`)
  }
  if (status === 200 && path.startsWith('/assets/')) {
    assert.match(response.headers.get('cache-control'), /immutable/)
    if (path.endsWith('.wasm')) {
      assert.equal(
        response.headers.get('content-encoding'),
        'gzip',
        `${path}: expected gzip Content-Encoding for WASM`,
      )
      assert.match(
        response.headers.get('vary') ?? '',
        /accept-encoding/i,
        `${path}: expected Vary: Accept-Encoding`,
      )
    }
    const conditional = await fetch(`${origin}${path}`, {
      headers: { 'If-None-Match': response.headers.get('etag') },
    })
    assert.equal(conditional.status, 304)
    if (process.env.CSP_HEADER)
      assert.ok(conditional.headers.has(process.env.CSP_HEADER))
  }
  if (['/', '/favicon.ico', '/site-config.js'].includes(path)) {
    assert.match(response.headers.get('cache-control'), /no-cache/)
  }
  await response.arrayBuffer()
}

const dotfile = await fetch(`${origin}/.env`, { redirect: 'manual' })
assert.equal(dotfile.status, 404, '/.env should be denied')
await dotfile.arrayBuffer()

const post = await fetch(`${origin}/`, { method: 'POST', redirect: 'manual' })
assert.equal(post.status, 405, 'POST / should be rejected')
if (process.env.CSP_HEADER) {
  assert.ok(
    post.headers.has(process.env.CSP_HEADER),
    'POST 405 keeps security headers',
  )
}
await post.arrayBuffer()

console.log(
  `Verified ${cases.length} nginx responses, caching and conditional requests`,
)
