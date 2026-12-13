import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import i18n from '../i18n'
import { json, renderWithProviders, stubFetch } from '../test/renderWithProviders'
import PlanPage from './PlanPage'

vi.mock('../lib/webgl', () => ({ hasWebGL: () => true }))
vi.mock('../components/map/WorldMap', () => ({ default: () => <div data-testid="map" /> }))

const results = [
  { id: 'wd:Q160894', name: 'Tunja', kind: 'city', category: null, lat: 5.535, lng: -73.367, subtitle: 'Boyacá, Colombia' },
]

const me = { id: 'u1', name: 'Samuel Díaz', email: null, avatarUrl: null }

describe('PlanPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('es')
  })

  afterEach(() => vi.unstubAllGlobals())

  it('adds a searched place to the active day', async () => {
    stubFetch((url) => (url.includes('/api/places/search') ? json(results) : undefined))
    renderWithProviders(<PlanPage />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Tun' } })

    const option = await screen.findByRole('option', { name: /Tunja/ }, { timeout: 2000 })
    fireEvent.mouseDown(option)

    const day = screen.getByRole('button', { name: /Día 1/ }).closest('li') as HTMLElement
    expect(within(day).getByText('Tunja')).toBeInTheDocument()
  })

  it('adds days and keeps the draft between visits', async () => {
    stubFetch(() => undefined)
    const { unmount } = renderWithProviders(<PlanPage />)
    fireEvent.change(screen.getByLabelText('Nombre del viaje'), { target: { value: 'Boyacá en 3 días' } })
    fireEvent.click(screen.getByRole('button', { name: '+ Día' }))
    expect(screen.getByRole('button', { name: /Día 2/ })).toBeInTheDocument()
    unmount()

    renderWithProviders(<PlanPage />)
    expect(screen.getByLabelText('Nombre del viaje')).toHaveValue('Boyacá en 3 días')
    expect(screen.getByRole('button', { name: /Día 2/ })).toBeInTheDocument()
  })

  it('saves the trip for a signed-in user and then tracks changes', async () => {
    localStorage.setItem('atlas.token', 'token-123')
    const fetchMock = stubFetch((url, init) => {
      if (url.includes('/api/auth/me')) return json(me)
      if (url.includes('/api/auth/config')) return json({ googleEnabled: true, loginPath: '/oauth2/authorization/google' })
      if (url.endsWith('/api/trips') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body))
        return json({ id: 't1', version: 0, role: 'owner', owner: me, shareToken: null, members: [], updatedAt: '2026-12-13T00:00:00Z', ...body }, 201)
      }
      return undefined
    })
    renderWithProviders(<PlanPage />)
    fireEvent.change(screen.getByLabelText('Nombre del viaje'), { target: { value: 'Boyacá' } })

    fireEvent.click(await screen.findByRole('button', { name: 'Guardar viaje' }))
    expect(await screen.findByText('Guardado')).toBeInTheDocument()

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect((post[1]!.headers as Record<string, string>).Authorization).toBe('Bearer token-123')
    expect(JSON.parse(String(post[1]!.body)).title).toBe('Boyacá')

    fireEvent.change(screen.getByLabelText('Nombre del viaje'), { target: { value: 'Boyacá 2' } })
    await waitFor(() => expect(screen.getByText('Cambios sin guardar')).toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeEnabled()
  })
})
