import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import i18n from './i18n'

describe('App', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('es')
  })

  it('renders the landing hero', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Atlas')
    expect(screen.getByRole('link', { name: 'Empezar a explorar' })).toBeInTheDocument()
  })

  it('switches language to English', async () => {
    await i18n.changeLanguage('en')
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Start exploring' })).toBeInTheDocument()
  })
})
