import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import i18n from '../../i18n'
import { json, renderWithProviders, stubFetch } from '../../test/renderWithProviders'
import PlanPage from '../../pages/PlanPage'

vi.mock('../map/WorldMap', () => ({ default: () => <div data-testid="map" /> }))

const me = { id: 'u1', name: 'Samuel Díaz', email: null, avatarUrl: null }
const tunja = { id: 'wd:Q160894', name: 'Tunja', kind: 'city', category: null, lat: 5.535, lng: -73.367, subtitle: 'Boyacá, Colombia' }
const suggestion = {
  destination: 'Tunja',
  summary: 'Un día por el centro histórico.',
  days: [
    {
      title: 'Centro',
      stops: [
        { placeId: 'osm:1', name: 'Plaza de Bolívar', kind: 'poi', subtitle: null, lat: 5.53, lng: -73.36, note: 'Empieza aquí' },
        { placeId: 'osm:2', name: 'Casa del Fundador', kind: 'poi', subtitle: null, lat: 5.531, lng: -73.361, note: null },
      ],
    },
  ],
}

describe('SuggestPanel', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('es')
  })

  afterEach(() => vi.unstubAllGlobals())

  it('stays hidden when suggestions are not configured', async () => {
    const fetchMock = stubFetch((url) => (url.includes('/api/ai/status') ? json({ enabled: false }) : undefined))
    renderWithProviders(<PlanPage />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/ai/status'), expect.anything()))
    expect(screen.queryByRole('button', { name: /Sugerir un itinerario/ })).not.toBeInTheDocument()
  })

  it('builds a plan from real places and puts it in the trip', async () => {
    localStorage.setItem('atlas.token', 'token-123')
    let sent: Record<string, unknown> | undefined
    stubFetch((url, init) => {
      if (url.includes('/api/ai/status')) return json({ enabled: true })
      if (url.includes('/api/auth/me')) return json(me)
      if (url.includes('/api/auth/config')) return json({ googleEnabled: true, loginPath: '/oauth2/authorization/google' })
      if (url.includes('/api/places/search')) return json([tunja])
      if (url.includes('/api/ai/itinerary')) {
        sent = JSON.parse(String(init?.body))
        return json(suggestion)
      }
      return undefined
    })
    renderWithProviders(<PlanPage />)

    fireEvent.click(await screen.findByRole('button', { name: /Sugerir un itinerario/ }))
    const panel = screen.getByText(/lugares reales cercanos/).closest('section') as HTMLElement
    fireEvent.change(within(panel).getByRole('combobox'), { target: { value: 'Tun' } })
    fireEvent.mouseDown(await within(panel).findByRole('option', { name: /Tunja/ }, { timeout: 2000 }))
    fireEvent.click(within(panel).getByRole('button', { name: 'Comida' }))
    fireEvent.click(await within(panel).findByRole('button', { name: 'Sugerir' }))

    expect(await within(panel).findByText('Un día por el centro histórico.')).toBeInTheDocument()
    expect(sent).toMatchObject({ destinationId: 'wd:Q160894', days: 2, interests: ['culture', 'food'], pace: 'normal', lang: 'es' })

    fireEvent.click(within(panel).getByRole('button', { name: 'Usar este plan' }))
    const day = screen.getByRole('button', { name: /Día 1/ }).closest('li') as HTMLElement
    expect(within(day).getByText('Plaza de Bolívar')).toBeInTheDocument()
    expect(within(day).getByText('Casa del Fundador')).toBeInTheDocument()
  })
})
