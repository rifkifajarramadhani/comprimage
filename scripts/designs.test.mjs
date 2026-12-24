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

const withoutComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

// Looks are utilities in the markup. A rule here would sit outside every layer
// and beat them.
test.each(DESIGNS)('$id sets tokens and nothing else', async ({ id }) => {
  const css = await readFile(`src/styles/designs/${id}.css`, 'utf8')
  const properties = [
    ...withoutComments(css).matchAll(/(?:^|[{;])\s*([\w-]+)\s*:/g),
  ].map(([, property]) => property)
  expect(properties.length).toBeGreaterThan(0)
  expect(
    properties.filter((name) => !/^(--|color-scheme$)/.test(name)),
  ).toEqual([])
})

test('stylesheets do not define classes', async () => {
  for (const file of ['src/styles.css', 'src/styles/motion.css']) {
    const css = withoutComments(await readFile(file, 'utf8'))
      .replace(/@(?:import|plugin|custom-variant)[^;]*;/g, '')
      .replace(/\d*\.\d+/g, '')
    expect(css.match(/\.[a-z][\w-]*/gi) ?? []).toEqual([])
  }
})

// theme-color cannot read a CSS variable, so the two copies can drift apart.
test('Quiet Studio browser chrome matches its canvas', async () => {
  const css = await readFile('src/styles/designs/terminal.css', 'utf8')
  const [light, dark] = [...css.matchAll(/--canvas: (#[0-9a-f]{6});/g)].map(
    ([, value]) => value,
  )
  const design = DESIGNS.find(({ id }) => id === 'terminal')
  expect(design?.themeColor).toEqual({ light, dark })
})

test('the default design is registered', () => {
  expect(DESIGNS.map(({ id }) => id)).toContain(DEFAULT_DESIGN)
})
