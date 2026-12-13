import { fireEvent, screen } from '@testing-library/react'
import { json, renderWithProviders, stubFetch } from '../test/renderWithProviders'
import i18n from '../i18n'
import ExplorePage from './ExplorePage'

vi.mock('../lib/webgl', () => ({ hasWebGL: () => true }))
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
    const fetchMock = stubFetch((url) => (url.includes('/api/places/reverse') ? json(card) : undefined))

    renderWithProviders(<ExplorePage />)
    fireEvent.click(await screen.findByTestId('map'))

    expect(await screen.findByRole('heading', { name: 'Tunja' })).toBeInTheDocument()
    expect(screen.getByText(/capital del departamento de Boyacá/)).toBeInTheDocument()
    expect(screen.getByText(/habitantes/)).toBeInTheDocument()
    const url = fetchMock.mock.calls.map(([input]) => String(input)).find((u) => u.includes('/api/places/')) ?? ''
    expect(url).toContain('/api/places/reverse')
    expect(url).toContain('zoom=8')

    fireEvent.click(screen.getByRole('button', { name: 'Añadir al día 1' }))
    expect(screen.getByRole('link', { name: /En tu viaje/ })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('atlas.draft') ?? '{}').days[0].stops[0].name).toBe('Tunja')
  })

  it('explains when nothing is found', async () => {
    stubFetch((url) => (url.includes('/api/places/reverse') ? json({ message: 'x' }, 404) : undefined))

    renderWithProviders(<ExplorePage />)
    fireEvent.click(await screen.findByTestId('map'))

    expect(await screen.findByText(/No encontramos ningún lugar conocido/)).toBeInTheDocument()
  })
})
