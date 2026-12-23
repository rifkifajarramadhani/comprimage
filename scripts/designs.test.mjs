// @vitest-environment node
import { readFile } from 'node:fs/promises'
import { expect, test } from 'vitest'
import { DEFAULT_DESIGN, DESIGNS } from '../src/lib/design.ts'

// A design that is registered but not styled would render the app unstyled.
test.each(DESIGNS)(
  '$id ships a scoped, imported stylesheet',
  async ({ id }) => {
    const css = await readFile(`src/styles/designs/${id}.css`, 'utf8')
    expect(css).toContain(`[data-design='${id}'] {`)
    expect(css).toContain(`.dark[data-design='${id}'] {`)
    expect(await readFile('src/styles.css', 'utf8')).toContain(
      `@import './styles/designs/${id}.css';`,
    )
  },
)

test('the default design is registered', () => {
  expect(DESIGNS.map(({ id }) => id)).toContain(DEFAULT_DESIGN)
})
