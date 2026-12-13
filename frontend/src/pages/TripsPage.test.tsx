import { screen } from '@testing-library/react'
import i18n from '../i18n'
import { json, renderWithProviders, stubFetch } from '../test/renderWithProviders'
import TripsPage from './TripsPage'

const me = { id: 'u1', name: 'Samuel Díaz', email: null, avatarUrl: null }

describe('TripsPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('es')
  })

  afterEach(() => vi.unstubAllGlobals())

  it('asks to sign in when there is no session', async () => {
    stubFetch((url) => (url.includes('/api/auth/config') ? json({ googleEnabled: true, loginPath: '/oauth2/authorization/google' }) : undefined))
    renderWithProviders(<TripsPage />)
    expect(await screen.findByRole('button', { name: 'Entrar con Google' })).toBeInTheDocument()
  })

  it('lists saved and shared trips', async () => {
    localStorage.setItem('atlas.token', 'token-123')
    stubFetch((url) => {
      if (url.includes('/api/auth/me')) return json(me)
      if (url.endsWith('/api/trips'))
        return json([
          { id: 't1', title: 'Boyacá', role: 'owner', owner: me, dayCount: 2, stopCount: 5, updatedAt: '2026-12-13T00:00:00Z' },
          { id: 't2', title: 'Lisboa', role: 'editor', owner: { id: 'u2', name: 'Ana', avatarUrl: null }, dayCount: 3, stopCount: 9, updatedAt: '2026-12-12T00:00:00Z' },
        ])
      return undefined
    })
    renderWithProviders(<TripsPage />)

    expect(await screen.findByText('Boyacá')).toBeInTheDocument()
    expect(screen.getByText('2 días · 5 paradas')).toBeInTheDocument()
    expect(screen.getByText(/Compartido por Ana/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Eliminar' })).toHaveLength(1)
  })
})
