import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import i18n from './i18n'

vi.mock('./components/landing/EarthScene', () => ({ default: () => <div data-testid="earth" /> }))
vi.mock('./lib/webgl', () => ({ hasWebGL: () => true }))
vi.mock('./components/map/WorldMap', () => ({ default: () => <div data-testid="map" /> }))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('es')
  })

  it('renders the landing hero', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Atlas')
    expect(screen.getByRole('button', { name: 'Empezar a explorar' })).toBeInTheDocument()
  })

  it('switches language to English', async () => {
    await i18n.changeLanguage('en')
    renderAt('/')
    expect(screen.getByRole('button', { name: 'Start exploring' })).toBeInTheDocument()
  })

  it('shows the map on the explore page', async () => {
    renderAt('/explorar')
    expect(await screen.findByTestId('map')).toBeInTheDocument()
    expect(screen.getByText(/Haz clic en cualquier punto/)).toBeInTheDocument()
  })
})
