# Comprimage Design System

Two designs ship. [`terminal`](#quiet-studio-design) is the default Quiet Studio
experience and [`blocks`](#blocks-design) remains an alternate visual system.

## Quiet Studio design

Quiet Studio is a calm, image-first workbench for people who need one good file
quickly. The image and its before/after result carry the visual weight. Controls
are a quiet inspector rail, and educational content follows the workflow instead
of competing with it.

- Product register: precise, trustworthy, and plain-spoken.
- Color strategy: neutral graphite surfaces that do not tint how a photo is
  judged, and one marine-blue action color taken from the logo's navy.
- Typography: Jost Variable for interface and reading copy. JetBrains Mono
  Variable is reserved for dimensions, file sizes, and codec values. Both are
  self-hosted.
- Signature: the open preview surface framed by a calm control rail.
- Theme strategy: light and dark are equal. `system` remains the default.

## Switchable designs

Each design is a complete look and is independent of the light/dark theme. The
active design is the `data-design` attribute on `<html>`. Quiet Studio is the
site default. The Settings picker remains available for visitors who prefer the
Blocks design.

To add a design, register it in `src/lib/design.ts`, add its tokens in
`src/styles/designs/<id>.css`, import that file in `src/styles.css`, and add a
`@custom-variant` for it beside `terminal` and `blocks`. Leave the other design
files alone so switching back restores them exactly.

## Styling

Styles are Tailwind utilities in the markup. Plain CSS is for motion that a
utility cannot express.

| File | Holds |
| --- | --- |
| `src/styles.css` | `@theme` names, variants, and element defaults in `@layer base` |
| `src/styles/designs/*.css` | Token values for each design, and nothing else |
| `src/styles/motion.css` | Motion tokens, keyframes, view transitions, sequences |

- Unprefixed utilities are shared. Use `blocks:` or `terminal:` for what differs.
  A design prefix beats an unprefixed utility, including one with a breakpoint,
  so repeat the breakpoint after it: `blocks:lg:p-0`.
- Never write a rule outside a layer to set a look: it beats every utility, and
  classes in the markup stop working without a warning.
- When a look repeats, make a component (`PageTitle`, `SectionLabel`,
  `SavingCard`) or a shared constant (`CTA`), not a CSS class.
- When a whole area needs other colours, as the Blocks header does, reassign the
  tokens for its `data-slot` in the design file. Plain utilities then follow.
- Turn a focus outline off with `terminal:outline-none`, never `outline-none`,
  so the Blocks focus outline stays. The comparison divider is the exception: it
  outlines its handle.
- In `cn()`, put `leading-*` after `text-*`, or the size removes it.
- Simple transitions are utilities. Named animations are `--animate-*` tokens in
  `motion.css`, used as `motion-safe:animate-*`. Rules there select `data-slot`.

## Tokens

Semantic color tokens live in `src/styles/designs/terminal.css` for Quiet Studio
and `src/styles/designs/blocks.css` for Blocks.

### Color roles

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `--canvas` | `#f5f6f7` | `#131517` |
| Panel | `--surface` | `#ffffff` | `#1a1d20` |
| Text | `--ink` | `#14181c` | `#f3f5f7` |
| Reading copy | `--body` | `#3b434b` | `#cdd3d9` |
| Action | `--brand` | `#0f4f7c` | `#86bfe8` |
| Selected fill | `--brand-soft` | `#e1ecf5` | `#1d3547` |
| Logo square | `--mark-signal` | `#f2b632` | `#f2b632` |

`--brand` is reserved for active, focused, processing, successful, privacy, and
primary-action states. Success shares its hue, so always pair it with words or a
sign. `--mark-signal` belongs to the wordmark alone. Text tokens keep at least
4.5:1 on every surface, and `--line-strong` and `--focus` keep 3:1.

When `--canvas` changes, update `themeColor` in `src/lib/design.ts` and the
copied values in `public/404.html`.

### Geometry and spacing

Use the shared 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, and 80px spacing scale.
Quiet Studio uses 12px radius for primary surfaces (`rounded-panel`), 8px radius
for controls (`rounded-control`), and quiet one-pixel borders. Shadows are reserved for overlays. Interactive targets
are at least 40px on desktop and 44px on touch screens.

### Type scale

Page titles use Jost at 32–56px with a tight line-height and strong weight.
Section titles use 22–26px. Body copy uses 15–16px with 1.55–1.7 line-height.
Technical values, dimensions, and file sizes use JetBrains Mono at 12–14px.

## Components

- Header: compact sticky bar with the Comprimage wordmark, five core tools, Help,
  Settings, and the theme switch. About remains in the footer.
- Home: one clear promise, one upload action, a short tool list, and a compact
  privacy explanation.
- Tool workspace: short intro, large upload or result surface, preview-first
  content, and a 340px inspector rail on wide screens. The image stays in view
  while a longer rail scrolls.
- Controls: grouped by task with visible labels. Advanced options stay below
  the primary choices.
- FAQ: dedicated `/faq` page with search, topic filters, native disclosure
  accordions, and shared FAQPage structured data. Tool guides link to it rather
  than repeat the full question list.
- About: a plain headline, then ruled sections with the heading beside its
  content on wide screens. Limits are read from `src/lib/image-limits.ts`.
- Settings: grouped rows separated by hairlines. Theme stays in the header and
  design selection remains in Settings.

## Motion and layering

Motion shows what changed, where it went, or that processing is active. Use the
existing motion tokens in `src/styles/motion.css`. Quiet Studio uses a short
220ms arrival for page surfaces, transitions on focus and selection, and the
existing view transition when an upload becomes a result. FAQ answers unfold
from their question in 280ms and fold back in 180ms. Nothing fades in on scroll. `prefers-reduced-motion: reduce` removes movement while preserving the
final state.

## Responsive behavior

Below 1024px, the inspector rail and the preview stack, and neither is sticky. Below 768px, the header navigation collapses, page gutters are 20px,
and interactive targets are at least 44px. The FAQ category list becomes a
horizontally scrollable row above the questions. Long filenames truncate
visually while preserving their full accessible names.

## Accessibility

Target WCAG 2.2 AA. Use semantic headings, native buttons and disclosure
controls, visible `:focus-visible` rings, and live regions for processing and
errors. Never rely on color alone for success, warning, or failure. Preserve
logical DOM order when the workspace stacks.

## Do not use

Do not add atmospheric glows, decorative gradients, glassmorphism, background
grids, fake terminal chrome, oversized marketing typography, repeated card grids,
or arbitrary colors, radii, spacing, shadows, or z-index values outside tokens.

## Blocks design

File size drawn as countable squares, after Isotype pictorial statistics. It is
for people who want one smaller file quickly, not for editing. The accessibility
rules above apply to it unchanged. Its tokens are in
`src/styles/designs/blocks.css` and its styles use the `blocks:` variant.

### Rules

- One square is a round amount of data, always stated beside the grid. Never
  draw squares as decoration or let them stand for anything but file size. The
  brand mark is the one exception.
- Green squares stay, pale brick squares leave, bright red squares were added.
  The words beside the grid carry the same meaning without colour.
- Yellow means the answer: the drop area before, the saving after. Do not use it
  for anything else on a page, apart from the small active marks in the header.
- Each output format keeps one colour everywhere (`--format-*`).
- Flat colour, square corners, no gradients. Shadows only on overlays.
- Common choices are visible as tiles (native radios). Fine controls go under
  **More options**, never beside the common ones.

### Colour

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `--canvas` | `#dbe7ec` | `#0d1c27` |
| Panel | `--surface` | `#ffffff` | `#162c3b` |
| Text | `--ink` | `#102330` | `#eef5f8` |
| Action | `--brand` | `#146a46` | `#74d3a6` |
| Header | `--header-bg` | `#0b3c5d` | `#0b3c5d` |
| Answer | `--blocks-signal` | `#f2b632` | `#f2b632` |
| Kept | `--blocks-kept` | `#1c7c54` | `#45b083` |
| Gone | `--blocks-gone` | `#f0c2b7` | `#5e332b` |
| Added | `--blocks-added` | `#d8432b` | `#f0705a` |

### Brand mark

Six white squares step down 3, 2, 1 to one yellow square on navy: many become
few. Squares are 4 units with 1 unit between them, on a 3×3 grid; the two empty
places stay empty. `public/comprimage-mark.svg` is the source, and the header
repeats it in markup. Icons use whole-pixel units, and maskable icons keep the mark
inside the central 80% circle. The icons are shared by both designs, because
files cannot follow a visitor's choice.

### Type

Jost Variable, self-hosted, for everything. Its x-height is small, so the shared
size steps run larger than in `terminal`: 15, 17, and 18px. Titles are 600 at
34–52px; the saving figure is 600 at 64–96px. Numbers are tabular.

### Layout

- From 1024px, a loaded image fills one window: photo and squares on the left, a
  344px column on the right with the saving, the choices, and Download at its
  foot. If the choices do not fit, that panel scrolls; Download never moves.
- Below 1024px the order is photo, saving, squares, choices, with Download pinned
  to the bottom edge. The photo area takes the photo's own shape.
- Batch follows the same order, with the file list in place of the photo.
- Before an image is loaded, controls that would do nothing are not shown.

### Motion

One moment, in order: the yellow drop area becomes the yellow saving panel, whose
text wipes in from the left (240ms) and never scales; the
squares that leave shrink and turn pale (420ms each, 7ms apart) while the saving
counts up (700ms); the divider sweeps the result in over the original (800ms).
Squares change outward from the previous edge, so a small change answers at once,
and squares that already left do not leave again. Reduced motion shows the end
state at once.

"Updating…" and the slow pass over the squares wait 350ms, so quick changes do not
flash them.

### Building for both designs

- Prerendered markup must be the same in both designs and differ only through
  CSS: the `blocks:` and `terminal:` variants. Branching in React there
  would flash the wrong design.
- `useDesign()` may choose a different component only once an image is loaded.
