import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import '../../i18n'
import SafeMap from './SafeMap'

vi.mock('./WorldMap', () => ({
  default: () => {
    throw new Error('WebGL context lost')
  },
}))

const webgl = vi.hoisted(() => ({ available: false }))
vi.mock('../../lib/webgl', () => ({ hasWebGL: () => webgl.available }))

describe('SafeMap', () => {
  it('explains the problem when the browser has no WebGL', () => {
    render(<SafeMap markers={[]} />)
    expect(screen.getByRole('note')).toBeInTheDocument()
  })

  it('keeps the rest of the page when the map crashes', async () => {
    webgl.available = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <div>
        <p>Panel</p>
        <SafeMap markers={[]} />
      </div>,
    )
    expect(await screen.findByRole('note')).toBeInTheDocument()
    expect(screen.getByText('Panel')).toBeInTheDocument()
  })
})
