import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import AuthProvider from '../state/AuthProvider'
import ItineraryProvider from '../state/ItineraryProvider'

export function renderWithProviders(ui: ReactNode, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ItineraryProvider>{ui}</ItineraryProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

type Handler = (url: string, init?: RequestInit) => Response | undefined

/** Fetch stub that answers by URL; anything unhandled gets a 503. */
export function stubFetch(handler: Handler) {
  const mock = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init) ?? new Response('{}', { status: 503 })),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
