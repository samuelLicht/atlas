import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import i18n from '../i18n'
import ItineraryProvider from '../state/ItineraryProvider'
import PlanPage from './PlanPage'

vi.mock('../components/map/WorldMap', () => ({ default: () => <div data-testid="map" /> }))

const results = [
  { id: 'wd:Q160894', name: 'Tunja', kind: 'city', category: null, lat: 5.535, lng: -73.367, subtitle: 'Boyacá, Colombia' },
]

function renderPlan() {
  return render(
    <MemoryRouter>
      <ItineraryProvider>
        <PlanPage />
      </ItineraryProvider>
    </MemoryRouter>,
  )
}

describe('PlanPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('es')
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/api/places/search')) return Promise.resolve(new Response(JSON.stringify(results)))
        return Promise.resolve(new Response('{}', { status: 503 }))
      }),
    )
  })

  afterEach(() => vi.unstubAllGlobals())

  it('adds a searched place to the active day', async () => {
    renderPlan()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Tun' } })

    const option = await screen.findByRole('option', { name: /Tunja/ }, { timeout: 2000 })
    fireEvent.mouseDown(option)

    const day = screen.getByRole('button', { name: /Día 1/ }).closest('li') as HTMLElement
    expect(within(day).getByText('Tunja')).toBeInTheDocument()
  })

  it('adds days and keeps the draft between visits', async () => {
    const { unmount } = renderPlan()
    fireEvent.change(screen.getByLabelText('Nombre del viaje'), { target: { value: 'Boyacá en 3 días' } })
    fireEvent.click(screen.getByRole('button', { name: '+ Día' }))
    expect(screen.getByRole('button', { name: /Día 2/ })).toBeInTheDocument()
    unmount()

    renderPlan()
    expect(screen.getByLabelText('Nombre del viaje')).toHaveValue('Boyacá en 3 días')
    expect(screen.getByRole('button', { name: /Día 2/ })).toBeInTheDocument()
  })
})
