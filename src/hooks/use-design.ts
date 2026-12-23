import type { DesignId } from '#/lib/design.ts'
import { resolveDesign } from '#/lib/design.ts'
import { useSettingsStore } from '#/stores/settings-store.ts'

/**
 * The active design, for layouts too different to share markup. Only call this
 * under UI that needs an image to exist: prerendered markup is always the
 * build's default, so branching there would flash. Use the `blocks:` CSS
 * variant for anything prerendered.
 */
export function useDesign(): DesignId {
  return resolveDesign(useSettingsStore((s) => s.design))
}
