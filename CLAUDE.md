# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Uses **Bun** only; Node and npm are not needed. `bunfig.toml` makes `bun run` execute package binaries with Bun despite their `node` shebangs. `bunx` ignores that setting, so prefer `bun run <bin>` or pass `bunx --bun`. Add shadcn components with `bunx --bun shadcn@latest add <component>`.

```bash
bun install
bun run dev              # dev server on http://localhost:3000
bun run build            # vite build + verify-seo.mjs
bun run test             # vitest run (all tests, once)
bun run lint             # biome lint
bun run format           # biome check --write (format + safe fixes)
bun run check            # biome check (CI lint + format gate)
bun run typecheck        # tsc --noEmit (CI type gate)
bun run generate-routes  # tsr generate — regenerate routeTree.gen.ts
```

Run a single test: `bun run vitest run src/lib/resize.test.ts` (or `bun run vitest -t "name"`). Tests are `*.test.ts` colocated in `src/lib`, run under jsdom.

## Commit workflow

Follow the full [checkpoint commit workflow](AGENTS.md#checkpoint-commit-workflow)
in [AGENTS.md](AGENTS.md), the repository-wide engineering guide.

- This is the user's standing request to commit. Commit each checkpoint as soon
  as its focused checks pass, without asking or waiting until the task is done.
  Follow any explicit user instruction to defer or skip commits. This
  workflow does not authorize pushing, force-pushing, or rewriting published
  history.
- The user decides which branch to work on. Never create or switch branches on
  your own initiative. If the user has not said where to work, ask before the
  first edit whether to use the current working branch or `main`. If you cannot
  ask, stay on the current branch. Create a branch only when asked.
- Before editing, list small, independently reviewable checkpoints in the plan
  or todo list, each with its intended `type(scope): summary` commit subject.
  A simple change can have one checkpoint and one commit.
- Implement one checkpoint with its tests and documentation, run focused checks,
  stage only its files or hunks, and run `git commit` before starting the next
  checkpoint. Preserve unrelated user changes. Never batch checkpoints into a
  final commit, amend earlier checkpoints to include later work, or bypass hooks
  with `--no-verify`.
- For code checkpoints, run affected Vitest tests, `bun run typecheck`, and
  `bun run biome check` on touched files. For documentation only, review the diff
  (Biome does not format Markdown here). Check the
  rendered UI for behavior or layout changes. Run the full `bun run test`,
  `bun run lint`, `bun run check`, and `bun run typecheck` before submitting, and
  commit any resulting fixes separately.
- A checkpoint is complete only after it is committed. Update any matching task
  checkbox or status in that commit. Before the final reply, confirm your
  changes are committed with `git status` and list the commits you created.

## Architecture

100% client-side static SPA — no backend, no database. Images never leave the browser.

**Processing pipeline** (`src/lib/process.ts`): `decode → (optional resize) → encode → Blob`. The key constraint driving the design: **object URLs are always minted on the main thread**, never inside a worker (blob URLs created in a worker are not reliably usable from the document). So `processToBlob` returns a raw `Blob` and the caller (`imagePool` or the main-thread fallback) creates the URL.

**Resampling**: downscales use progressive canvas draws (`canvas.ts`). Upscales use `src/lib/upscale.ts` (`@jsquash/resize`, loaded on demand): Lanczos3 for photos, hqx for pixel art. Keep `linearRGB: false` there (linear light darkens halos and is slower), and keep the alpha premultiply around hqx (it otherwise leaves dark fringes on transparent sprites). `hqxFactor` limits the intermediate buffer to 25 MP.

**Worker pool** (`src/workers/image-pool.ts`): a single lazily-created `ImagePool` singleton runs the pipeline off the main thread, shared by both the single-image hook and the batch queue. Requests are correlated by incrementing id and queued when workers are busy. `setSize` supports live resizing (from settings) — it terminates idle workers immediately and retires busy ones on task completion. Falls back to main-thread `processImage` when `Worker`/`OffscreenCanvas` are unavailable.

**Data flow**: `Dropzone → imageStore (Zustand) → ToolWorkspace → useImageProcessor → imagePool → Worker → BeforeAfter/Stats → Download`.

- `imageStore` holds one shared `SourceImage` so the home dropzone hands off to a tool without a re-drop and it survives switching tools. **The store owns the source object-URL lifecycle** — replacing/clearing releases it via `releaseSourceImage`.
- `ToolWorkspace` is the shared shell for resize/upscale/compress/convert. Each route builds its own `ProcessOptions` from its controls and passes them in; the workspace owns the source + processing.
- `useImageProcessor` debounces (150ms) so slider drags don't re-encode per pixel, and revokes superseded/unmounted result URLs to avoid leaks.
- `settingsStore` persists `AppSettings` (theme, worker concurrency, default format/quality, preventUpscale). Concurrency is clamped to `[1, MAX_CONCURRENCY=8]` and defaults to `navigator.hardwareConcurrency`.

**Routes** are file-based (TanStack Router). `routeTree.gen.ts` is generated — do not edit by hand; run `bun run generate-routes` after adding routes. The public `/faq` route owns the shared searchable Q&A content and FAQPage JSON-LD. Tool pages link to it instead of rendering duplicate question lists.

## Conventions

- **Import alias**: `#/*` maps to `src/*` (defined in both `package.json` imports and tsconfig; `@/*` also works in tsconfig). Imports include the `.ts`/`.tsx` extension (`allowImportingTsExtensions`).
- **File naming**: non-component files (`lib`, `hooks`, `stores`, `workers`, `types`) use **kebab-case** (`use-image-processor.ts`, `image-pool.ts`, `settings-store.ts`). Exported identifiers keep their JS-idiomatic casing (`useImageProcessor`, `imagePool`, `useSettingsStore`). React component files stay **PascalCase** (`Dropzone.tsx`); shadcn `ui/` files stay lowercase; `routes/*` filenames map to URLs — don't rename.
- **UI**: shadcn/ui (Radix) in `src/components/ui`, Tailwind CSS 4. Style with utilities in the markup, using the `blocks:` and `terminal:` variants for what differs between designs; there are no custom CSS classes. `src/styles.css` holds `@theme` names, variants, and base element defaults, and `src/styles/designs/*.css` holds token values only (`scripts/designs.test.mjs` enforces this). A rule outside a layer beats every utility, so do not add one for a look. See "Styling" in `DESIGN.md`.
- **Motion**: the only hand-written CSS rules are in `src/styles/motion.css` (tokens, keyframes, view transitions, sequences), selecting `data-slot`, rules in `DESIGN.md`. Use CSS first; no animation library. Swap layouts through `transitionView` (`src/lib/view-transition.ts`), and check `canMove()` before animating from script. `:not(:only-child)` does not work on `::view-transition-*`: style the pair, then override with `:only-child`.
- Components are organized by domain under `src/components` (upload, preview, controls, batch, layout, statistics).

## Build & deploy specifics

- `vite.config.ts` builds through Nitro's `static` preset, which prerenders the explicit `routes` list into `.output/public` and emits no server bundle. TanStack Start's own prerenderer stays disabled (it needs a server bundle Nitro does not write); Start only generates the sitemap from the same list. Add new routes to that list, to the route patterns in `docker/nginx/comprimage.conf` (unlisted routes 404 in production), and to `verify-nginx.mjs`. `scripts/verify-seo.mjs` validates the emitted route metadata and initial bundle budget. `INITIAL_GZIP_BUDGET` there is a ceiling, not a ratchet — the same commit measures ~1.5KB larger under Docker's Bun than locally, so it carries deliberate headroom. Lower it when an optimization actually shrinks the bundle; raise it only as a conscious decision.
- Two-stage Docker: `oven/bun` build → `nginx` serving `.output/public`. Served behind a shared Traefik edge proxy (no host ports). CI (`.github/workflows/deploy.yml`) validates pull requests and pushes to `main`; publishing to GHCR and the SSH deploy run only from a manual `workflow_dispatch` on `main`.
