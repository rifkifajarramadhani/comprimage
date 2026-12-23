// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { ResizeOptions } from '#/types/image.ts'
import type { DesignId } from '#/lib/design.ts'
import { UpscaleControls } from './UpscaleControls.tsx'

afterEach(cleanup)

function Harness({ design, width }: { design: DesignId; width: number }) {
  const [options, setOptions] = useState<ResizeOptions>({
    mode: 'width',
    value: 1280,
    keepAspectRatio: true,
    preventUpscaling: true,
  })
  return (
    <UpscaleControls
      source={{ width, height: 1000 }}
      options={options}
      onChange={setOptions}
      design={design}
    />
  )
}

describe.each([
  ['blocks', 'radio'],
  ['terminal', 'button'],
] as const)('UpscaleControls in %s', (design, role) => {
  it('asks for the image type only once the image is enlarged', () => {
    render(<Harness design={design} width={1000} />)
    expect(screen.queryByText('Image type')).toBeNull()
    fireEvent.click(screen.getByRole(role, { name: '2×' }))
    expect(screen.getByText('Image type')).toBeTruthy()
  })
  it('disables sizes over the output limit and says why', () => {
    render(<Harness design={design} width={2000} />)
    const disabled = (name: string) =>
      screen.getByRole<HTMLInputElement>(role, { name }).disabled
    expect([disabled('2×'), disabled('3×'), disabled('4×')]).toEqual([
      false,
      false,
      true,
    ])
    expect(screen.getByText(/25 megapixel limit/)).toBeTruthy()
  })
  it('says so when the image cannot be enlarged at all', () => {
    render(<Harness design={design} width={7000} />)
    expect(screen.getByText(/too large to enlarge/)).toBeTruthy()
  })
})
