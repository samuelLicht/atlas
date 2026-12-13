import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import i18n from '../i18n'
import ItineraryProvider from '../state/ItineraryProvider'
import ExplorePage from './ExplorePage'

vi.mock('../components/map/WorldMap', () => ({
  default: ({ onMapClick }: { onMapClick?: (p: { lat: number; lng: number }, zoom: number) => void }) => (
    <button type="button" data-testid="map" onClick={() => onMapClick?.({ lat: 5.53, lng: -73.36 }, 8)} />
  ),
}))

const card = {
  id: 'wd:Q160894',
  name: 'Tunja',
  kind: 'city',
  category: null,
  lat: 5.53,
  lng: -73.36,
  countryCode: 'CO',
  country: 'Colombia',
  population: 172548,
  summary: 'Tunja es la capital del departamento de Boyacá.',
  imageUrl: null,
  address: null,
  website: null,
  wikipediaUrl: 'https://es.wikipedia.org/wiki/Tunja',
  wikivoyageUrl: null,
  sources: ['Wikidata', 'Wikipedia'],
  updatedAt: '2026-12-13T10:00:00Z',
}

describe('ExplorePage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('es')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the place card for the clicked point', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(card), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <ItineraryProvider>
          <ExplorePage />
        </ItineraryProvider>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByTestId('map'))

    expect(await screen.findByRole('heading', { name: 'Tunja' })).toBeInTheDocument()
    expect(screen.getByText(/capital del departamento de Boyacá/)).toBeInTheDocument()
    expect(screen.getByText(/habitantes/)).toBeInTheDocument()
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toContain('/api/places/reverse')
    expect(url).toContain('zoom=8')

    fireEvent.click(screen.getByRole('button', { name: 'Añadir al día 1' }))
    expect(screen.getByRole('link', { name: /En tu viaje/ })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('atlas.draft') ?? '{}').days[0].stops[0].name).toBe('Tunja')
  })

  it('explains when nothing is found', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'x' }), { status: 404 })))

    render(
      <MemoryRouter>
        <ItineraryProvider>
          <ExplorePage />
        </ItineraryProvider>
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByTestId('map'))

    expect(await screen.findByText(/No encontramos ningún lugar conocido/)).toBeInTheDocument()
  })
})
