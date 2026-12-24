# Comprimage

Fast, privacy-first image toolkit. Resize, compress, and convert images entirely in your browser — images never leave your device. No uploads, no accounts, no waiting.

Live at **https://comprimage.my.id**

## Features

- **Resize** — scale by width, height, longest edge, or percentage; aspect ratio locked, upscaling blocked until you ask for it; enlarge 2×, 3×, or 4× without AI (Lanczos3 for photos, hqx for pixel art)
- **Compress** — quality slider with live savings preview at full resolution
- **Convert** — move between JPG, PNG, WebP, and AVIF
- **Batch** — queue multiple images and download results as a ZIP
- **FAQ / Help** — searchable answers about privacy, quality, formats, resizing, and batch processing
- **Settings** — theme and design preference, default output format/quality, worker concurrency

## Tech stack

- [TanStack Start](https://tanstack.com/start) (with [Nitro](https://nitro.build/)'s static preset for prerendering), [TanStack Router](https://tanstack.com/router), React 19
- Tailwind CSS 4, [shadcn/ui](https://ui.shadcn.com/) (Radix)
- Zustand for image and settings state
- Web Workers + Canvas API for image processing
- Vitest, [Biome](https://biomejs.dev/) (lint + format), TypeScript
- Bun for install/build; Docker + nginx for production

## Project structure

```
comprimage/
├── docker/nginx/          # nginx prerendered-route config
├── public/                # favicon, social, robots, and error assets
├── scripts/               # SEO verification
├── src/
│   ├── components/        # UI by domain (upload, preview, controls, batch, layout, ui)
│   ├── hooks/             # useImageProcessor, useImageQueue
│   ├── lib/               # pipeline (process, resize, compress, convert, canvas, zip, download)
│   ├── routes/            # file-based pages (tools, faq, about, settings)
│   ├── stores/            # imageStore, settingsStore
│   ├── types/             # shared image/pipeline types
│   └── workers/           # image.worker.ts + ImagePool
├── Dockerfile
├── docker-compose.yml
└── DESIGN.md              # design tokens / visual system reference
```

### Routes

| Path        | Purpose                                     |
| ----------- | ------------------------------------------- |
| `/`         | Home — dropzone and tool overview           |
| `/resize`   | Scale images with live before/after preview |
| `/upscale`  | Enlarge 2×, 3×, or 4× without AI            |
| `/compress` | Shrink file size at the same dimensions     |
| `/convert`  | Change output format                        |
| `/batch`    | Process multiple images, download as ZIP    |
| `/faq`      | Searchable help and Q&A                    |
| `/about`    | Local processing and codec details          |
| `/settings` | Theme, defaults, and worker concurrency     |

## How it works

Users drop or select images via a shared dropzone. Imports inspect metadata before decoding and accept at most 50 MiB and 25 megapixels per image. Batch mode holds up to 50 loaded images and 100 megapixels across repeated additions, reads at most two images at once, preserves selection order, and reports skipped files individually. Imports can be cancelled; unclaimed previews are released. Resized output is also limited to 25 megapixels before allocating a canvas. The source image is held in a Zustand store so it carries across the resize, upscale, compress, and convert tools. Each tool builds `ProcessOptions` from its controls and hands them to a shared `ToolWorkspace`, which drives processing through an `ImagePool` of Web Workers. The tool shell uses the Quiet Studio layout, with the image and result surface taking visual priority over the controls rail. Repeated Q&A is consolidated into `/faq`, while tool guides link there contextually.

The pipeline is **decode → (optional resize) → encode → Blob**, implemented in `src/lib/process.ts`. Downscales use stepped canvas draws. Upscales go through `src/lib/upscale.ts`, which loads `@jsquash/resize` on demand and falls back to a canvas draw if it fails. Object URLs are minted on the main thread (blob URLs created inside a worker are not reliably usable from the document). When Web Workers or OffscreenCanvas are unavailable, processing falls back to the main thread, one task at a time. Worker errors, unreadable messages, dispatch failures, and five-minute timeouts settle the affected task and replace its worker. Timeouts start at dispatch; failed tasks are not retried automatically. Option changes, removal, clearing, and unmounting cancel obsolete tasks. Browser decoding and main-thread codecs may finish after cancellation, but their stale output is discarded.

```mermaid
flowchart LR
  Dropzone --> imageStore
  imageStore --> ToolWorkspace
  ToolWorkspace --> ImagePool
  ImagePool --> Worker["Web Worker"]
  Worker --> processPipeline["decode → resize? → encode"]
  processPipeline --> Preview["BeforeAfter + Stats"]
  Preview --> Download
```

## Getting started

Requires [Bun](https://bun.sh/) 1.5 or newer. `bun.lock` is the authoritative lockfile. Its version 3 format supports scoped dependency overrides and cannot be read by older Bun versions.

```bash
bun install
bun run dev        # http://localhost:3000
bun run build
bun run preview
bun run test
bun run lint
bun run format
bun run check      # lint + formatting (biome)
bun run typecheck  # types (tsc)
```

`build` prerenders every route through Nitro into `.output/public` and verifies the generated SEO metadata, sitemap, social image, and initial bundle size. Node.js and npm are not needed: `bunfig.toml` runs package binaries with Bun even when Node is installed, so local, CI, and Docker builds use the same runtime.

## Deployment (Docker)

Comprimage is a **100% client-side application with prerendered static HTML** (no backend, no database). It ships as a two-stage container: a **Bun** build stage produces the static output (`.output/public`), and an **nginx** stage serves it.

Files:

- `Dockerfile` — shared `dependencies` stage (`oven/bun:1.5.0`, `bun install --frozen-lockfile`) fanning out to a `development` stage (Vite dev server) and a `build` → `production` stage (`bun run build` → `nginx/nginx-unprivileged:1.30.9-alpine` serving `.output/public` as UID 101 on port `8080`)
- `docker/nginx/comprimage.conf` — clean prerendered route serving on port `8080`, real document/asset 404s, `server_tokens off`, GET/HEAD method restriction, request size/timeout bounds, dotfile denial, `no-cache` headers for branding assets, and long-lived caching for hashed `/assets`
- `docker-compose.yml` — two Compose profiles: `web-dev` (`--profile dev`) and `web-prod` (`--profile prod`, hardened with unprivileged port `8080`, read-only rootfs, `cap_drop: [ALL]` with zero Linux capabilities, `no-new-privileges`, `pids_limit`, and Traefik rate-limit + HSTS middlewares on the external `edge` network)
- `.env.example` — copy to `.env` to override `FRONTEND_DEV_PORT` (dev host port) and `IMAGE_TAG` (prod image)

Local development (hot-reloading Vite dev server on `http://localhost:3000`, source bind-mounted):

```bash
docker compose --profile dev up --build
```

The container installs from `bun.lock` each time it starts. After adding or pulling a dependency, restart it with `docker compose --profile dev restart web-dev`.

Production:

```bash
docker compose --profile prod up -d --build
```

TLS and routing are handled by the shared **Traefik** edge proxy (Let's Encrypt). The router uses a per-source-IP token bucket with `average=100`, `period=1s`, and `burst=200`. This permits a sustained 100 requests per second with burst capacity of 200 across documents and assets. It does not limit local image processing. The `web-prod` container joins the `edge` Docker network and publishes **no** host ports; routing is configured via Traefik labels on the `web-prod` service in `docker-compose.yml`.

### Changing the site design

The site can carry several visual designs and switch between them without a code
change, build, or deploy. There are two: `terminal` (Quiet Studio), the default,
and `blocks`. A visitor's own choice in **Settings → Design** wins; everyone else
gets the site-wide default. To use Blocks, write this to
`site-config/site-config.js` beside `docker-compose.yml` on the server (or in the
directory set by `SITE_CONFIG_DIR`):

```js
window.__COMPRIMAGE_SITE__ = { design: 'blocks' }
```

nginx reads the file per request, so the next page load uses it: no restart or
reload. Delete the file, or set `'terminal'`, to return to the Quiet Studio default. Design ids are
listed in `src/lib/design.ts`; an unknown id falls back to the build's default.
The container must have been started once with the `runtime` volume from
`docker-compose.yml`.

Validate a local production container with `docker exec <container> nginx -t` and `NGINX_ORIGIN=http://127.0.0.1:8088 bun scripts/verify-nginx.mjs`. The verifier expects the matching build assets under `.output/public/assets`; set `NGINX_ASSETS_DIR` when testing assets copied from a container. It checks health, routes, redirects, missing files, cache revalidation, and codec MIME types.

### CI

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) validates pull
requests and pushes to `main` using Bun 1.5.0, frozen installation, tests, lint,
formatting, type checking, production build, `bun audit`, and a `container-scan` job running
Trivy (`CRITICAL`/`HIGH` fixed OS and library CVEs) against the built
production image. Both audits block publishing on failure. The production stage
runs `apk upgrade` and is rebuilt without cache, so Alpine fixes released after
the nginx base image are included.

Pushes and pull requests never publish or deploy. To release, open **Actions →
deploy → Run workflow** and select `main`, or run `gh workflow run deploy.yml
--ref main`. Only successful validation and container scanning in that manual
run permit the publishing job to push GHCR images (with SPDX SBOM and SLSA build
provenance attestations) and the dependent SSH deployment to run. Workflow
tokens default to `contents: read`; publishing receives `packages: write`, and
deployment drops token permissions (`permissions: {}`) and runs under a
non-cancelling `deploy-production` concurrency lock. Every action uses a
reviewed full commit SHA with a release comment.
GitHub Actions and Docker image pins are updated by hand. Local changes do not
configure secrets, push images, or run production deployments.

The build generates `.output/nginx/security-headers.conf` outside `.output/public` by
hashing inline scripts in every emitted HTML document, including hydration and
error documents. The Docker image installs this nginx include and uses
`add_header_inherit merge` plus `always` to retain security headers in nested
locations and on errors. Rebuild when HTML changes; never edit deployed HTML
without regenerating the hashes.

For local CSP compatibility checks, run `bun scripts/security-headers.mjs
--report-only`, install the generated include into a local container serving the
same build, and reload nginx. Exercise themes, navigation, image previews, all
output formats, batch processing, and downloads while monitoring browser CSP
violations. Run the generator without that flag to restore enforcement, reload,
and repeat. `CSP_HEADER=content-security-policy bun scripts/verify-nginx.mjs`
also verifies headers on successful, redirect, asset, conditional, and error
responses. Use `content-security-policy-report-only` during the first pass.

Deployment requires `SSH_HOST_FINGERPRINT` alongside `SSH_HOST`, `SSH_USER`,
and `SSH_KEY` in GitHub Actions secrets. In the provider's authenticated console,
or through an already verified administrative SSH session, run:

```bash
ssh-keygen -l -E sha256 -f /etc/ssh/ssh_host_ed25519_key.pub
```

Store the `SHA256:...` field exactly, without the key size or comment. Verify the
host key type actually presented by the deployment server. The workflow rejects
missing or malformed fingerprints before the SSH action starts, and the action
rejects a fingerprint mismatch. Do not establish trust using `ssh-keyscan` over
an unverified connection. Obtain a rotated fingerprint through the trusted
channel before updating the secret. Configuring production secrets and deploying
remain operational steps outside these local changes.
