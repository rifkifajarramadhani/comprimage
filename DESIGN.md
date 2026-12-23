# Comprimage Design System

Two designs ship: [`blocks`](#blocks-design), the default, and `terminal`, which
every section before it describes.

## Direction

Comprimage is a calm, precise image workbench expressed through an approachable
terminal-style visual language. The interface should disappear behind the
user’s image, make local processing obvious, and communicate quality without
turning into terminal parody or a professional editor.

- Product register: focused, trustworthy, technically capable, plain-spoken.
- Color strategy: warm near-black neutrals with one soft-green functional accent.
- Theme strategy: light and dark are equal; `system` is the default.
- Typography: self-hosted JetBrains Mono Variable throughout the product UI.
- Depth: surface contrast and quiet borders. Shadows are reserved for overlays.
- Imagery: user images are the primary visual material.

## Switchable designs

Sections other than [Blocks design](#blocks-design) describe `terminal`. A design is a complete look and
is independent of the light/dark theme; the active one is the `data-design`
attribute on `<html>`. Each design owns one file in `src/styles/designs/`, scoped
to that attribute, holding its palette for both registers, fonts, and radii.
`src/styles.css` maps those values to component-facing tokens and must stay
design-neutral.

To add a design, register it in `src/lib/design.ts`, add its stylesheet, and
import that stylesheet in `src/styles.css`. Leave the existing design's file
alone so switching back restores it exactly. The Settings picker appears once two
designs are registered.

## Tokens

Semantic color tokens live in `src/styles/designs/terminal.css`.

### Color roles

- `background`: `#fdfcfc` in light mode and `#171514` in dark mode.
- `foreground`: primary ink.
- `surface`: controls rails, preview chrome, and grouped settings; use subtle
  neutral shifts rather than floating cards.
- `surface-raised`: hover, selected, and overlay surfaces.
- `border`: quiet structural separators.
- `primary`: `#3f9465` in light mode and `#72d49a` in dark mode, reserved for
  active, focused, processing, successful, privacy, and primary-action states.
- `success`, `warning`, `destructive`, `info`: state-rich semantic colors.
- `muted-foreground`: supporting copy that still meets WCAG AA.

### Geometry and spacing

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80px.
- Controls and panels: 2–6px radius, 1px borders, minimal or no shadow, and at
  least 40px desktop / 44px touch height.
- Pills: only for real status or compact segmented selection.
- Main content and workspace width: up to 1440px with compact responsive gutters.

### Type scale

- Page title: 32–40px, 700, line-height 1.1, commonly written as a `$` command.
- Section title: 22–26px, 650–700; utility sections use bracketed labels.
- Component title: 16–18px, 600.
- Body: 15–16px, line-height 1.55–1.7, max 70ch.
- UI label: 14px, 600.
- Caption/data: 12–14px; data may use monospace.

No serif display type, gradient text, or fluid marketing-sized headings.
Tracked uppercase is reserved for compact bracketed terminal labels.

## Components

- Header: compact 56px sticky bar with `[comprimage]`, primary tool navigation,
  a thin active-route underline, quiet About/Settings actions, and a
  three-segment theme switch (system/light/dark) that reuses the same active
  underline. Mobile uses a portalled dropdown menu; the theme switch stays in the
  bar at every width.
- Button: primary, secondary, outline, ghost, destructive, and icon variants;
  every variant has hover, focus, active, disabled, and loading treatment.
- Dropzone: a large dashed input surface with a visible browse action, file
  constraints, local-processing assurance, busy state, cancellation, and per-file rejection reasons. Keep valid files when others fail; lock selection until an import and its cleanup finish. Batch limits include previously loaded images. Clearing the batch cancels imports and processing.
- Tool workspace: command intro, sticky 300–320px control rail, horizontal result
  summary, and one cohesive before/after preview with a draggable divider and
  synchronized zoom.
- Settings: open grouped rows separated by hairlines, not stacked cards. Holds
  configuration only — theme lives in the header, where it is one click away.
- Batch: controls rail plus queue list; aggregate progress and download remain
  visible while results exist.
- Feedback: skeletons for processing, icon plus text for semantic state, and
  status messages announced to assistive technology.

## Motion and layering

Motion shows what changed, where it went, or that something was heard. Nothing
fades up on scroll, and no page makes a visitor wait for an entrance.

- Tokens live in `src/styles/motion.css`. Fast: 150ms; standard: 180ms;
  deliberate: 220ms; layout (a large element changing place or size): 380ms.
- Easing: `--motion-ease`, `cubic-bezier(0.22, 1, 0.36, 1)`, for arriving and
  answering; `--motion-ease-in` for leaving; `--motion-ease-move` for crossing the
  screen. No bounce. Leaving is quicker than arriving.
- Animate opacity, transform, clip-path, background, border, and shadow only.
- The old view fades out (100ms) before the new one fades in (220ms, after 60ms).
  Always name an animation on `::view-transition-old/new`: the browser's default
  adds both layers together and flashes too bright.
- Pages crossfade; the header stays live and the active tab slides. The drop area
  becomes the result, and clearing plays that back. A new theme opens out from the
  pressed switch. State changes that swap a layout go through `transitionView`.
- List rows arrive in turn, leave before they are removed, and the rest close the
  gap (`useListMotion`). Moves must survive being interrupted.
- Hover moves a child, never the element under the pointer.
- Loops only while something is working or waiting for a drop.
- `prefers-reduced-motion: reduce` removes movement. Views still crossfade, and
  every end state shows at once. Script checks `canMove()` first.
- A batch row's bar shrinks from the source size to the output size. When the queue
  is finished, "All done" appears and the package on Download all lifts once.
- Going back by a swipe the browser animates itself is not animated again.
- Terminal types its command out once, at 28ms a character.
- Z-index: sticky 20, dropdown 40, update/toast 60, tooltip 70.

## Responsive behavior

- Below 1024px: workspaces stack; controls are no longer sticky.
- Below 768px: desktop navigation collapses; page padding is 20px; previews and
  result summaries stack; all interactive targets are at least 44px.
- Below 480px: settings rows may stack when labels and controls cannot coexist.
- Long filenames truncate visually while preserving the full accessible name.
- No horizontal page scrolling at any supported width.

## Accessibility

- Target WCAG 2.2 AA.
- Never rely on color alone for success, warning, or error.
- Use visible `:focus-visible` rings with at least 3:1 contrast.
- Preserve logical DOM and keyboard order when layouts reflow.
- Announce processing, completion, and errors with appropriate live
  regions without repeatedly interrupting users.
- Decorative images use empty alt text; user preview images describe their role.

## Do not use

- Atmospheric glows, decorative gradients, glassmorphism, background grids, CRT
  effects, scanlines, fake terminal chrome, or excessive command syntax.
- Serif product headings, marketing kickers, or oversized hero typography.
- Repeated icon-heading-copy card grids or nested cards.
- External font requests, telemetry, or any resource that weakens the local-only
  privacy promise.
- Arbitrary colors, radii, spacing, shadows, or z-index values outside tokens.

## Blocks design

File size drawn as countable squares, after Isotype pictorial statistics. It is
for people who want one smaller file quickly, not for editing. The accessibility
rules above apply to it unchanged. Everything lives in
`src/styles/designs/blocks.css`.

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
repeats it in CSS. Icons use whole-pixel units, and maskable icons keep the mark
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
  CSS: the `blocks:` variant, `data-slot` hooks, and `BracketLabel`. Branching in
  React there would flash the wrong design.
- `useDesign()` may choose a different component only once an image is loaded.
