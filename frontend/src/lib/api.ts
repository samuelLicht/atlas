/** Small client for the Atlas API. */

export interface PlaceSummary {
  id: string
  name: string
  kind: string
  category: string | null
  lat: number
  lng: number
  subtitle: string | null
}

export interface PlaceCard {
  id: string
  name: string
  kind: string
  category: string | null
  lat: number
  lng: number
  countryCode: string | null
  country: string | null
  population: number | null
  summary: string | null
  imageUrl: string | null
  address: string | null
  website: string | null
  wikipediaUrl: string | null
  wikivoyageUrl: string | null
  sources: string[]
  updatedAt: string | null
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const BASE_URL = API_BASE_URL

const TOKEN_KEY = 'atlas.token'
type TokenListener = (token: string | null) => void
const tokenListeners = new Set<TokenListener>()

export const session = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token: string | null) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token)
      else localStorage.removeItem(TOKEN_KEY)
    } catch {
      // Storage disabled: the session lasts until the page is closed.
    }
    tokenListeners.forEach((listener) => listener(token))
  },
  subscribe(listener: TokenListener) {
    tokenListeners.add(listener)
    return () => {
      tokenListeners.delete(listener)
    }
  },
}

type Query = Record<string, string | number | undefined | null>

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`
}

export async function apiRequest<T>(path: string, init: RequestInit & { query?: Query } = {}): Promise<T> {
  const { query, headers, ...rest } = init
  const token = session.get()
  const response = await fetch(buildUrl(path, query), {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })
  if (response.status === 401 && token) session.set(null)
  if (!response.ok) {
    let message = response.statusText
    try {
      const body = (await response.json()) as { message?: string }
      if (body.message) message = body.message
    } catch {
      // The body was not JSON; keep the status text.
    }
    throw new ApiError(response.status, message)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const placesApi = {
  search: (q: string, lang: string, bias?: { lat: number; lng: number }, signal?: AbortSignal) =>
    apiRequest<PlaceSummary[]>('/api/places/search', { query: { q, lang, lat: bias?.lat, lng: bias?.lng }, signal }),
  reverse: (lat: number, lng: number, zoom: number, lang: string, signal?: AbortSignal) =>
    apiRequest<PlaceCard>('/api/places/reverse', { query: { lat, lng, zoom, lang }, signal }),
  nearby: (lat: number, lng: number, radius: number, lang: string, signal?: AbortSignal) =>
    apiRequest<PlaceSummary[]>('/api/places/nearby', { query: { lat, lng, radius, lang }, signal }),
  card: (id: string, lang: string, signal?: AbortSignal) =>
    apiRequest<PlaceCard>(`/api/places/${encodeURIComponent(id)}`, { query: { lang }, signal }),
}

export interface RouteLeg {
  distanceMeters: number
  durationSeconds: number
}

export interface RouteResult {
  profile: string
  distanceMeters: number
  durationSeconds: number
  legs: RouteLeg[]
  geometry: [number, number][]
}

export const routesApi = {
  route: (profile: string, coordinates: [number, number][], signal?: AbortSignal) =>
    apiRequest<RouteResult>('/api/routes', {
      method: 'POST',
      body: JSON.stringify({ profile, coordinates }),
      signal,
    }),
}

export interface Me {
  id: string
  name: string
  email: string | null
  avatarUrl: string | null
}

export interface AuthConfig {
  googleEnabled: boolean
  loginPath: string
}

export const authApi = {
  me: () => apiRequest<Me>('/api/auth/me'),
  config: () => apiRequest<AuthConfig>('/api/auth/config'),
  loginUrl: (path: string) => `${BASE_URL}${path}`,
}

export interface StopDto {
  placeId: string
  name: string
  kind: string
  subtitle?: string | null
  lat: number
  lng: number
  note?: string | null
}

export interface DayDto {
  stops: StopDto[]
}

export interface Person {
  id: string
  name: string
  avatarUrl: string | null
}

export type TripRole = 'owner' | 'editor'

export interface TripInputDto {
  title: string
  mode: string
  days: DayDto[]
  version?: number
}

export interface TripDetail {
  id: string
  title: string
  mode: string
  version: number
  role: TripRole
  owner: Person
  shareToken: string | null
  days: DayDto[]
  members: (Person & { role: TripRole })[]
  updatedAt: string
}

export interface TripSummary {
  id: string
  title: string
  role: TripRole
  owner: Person
  dayCount: number
  stopCount: number
  updatedAt: string
}

export interface SharedTrip {
  title: string
  mode: string
  owner: Person
  days: DayDto[]
  updatedAt: string
}

export interface InvitePreview {
  tripTitle: string
  owner: Person
  role: TripRole
  expired: boolean
}

export const tripsApi = {
  list: () => apiRequest<TripSummary[]>('/api/trips'),
  get: (id: string) => apiRequest<TripDetail>(`/api/trips/${id}`),
  create: (input: TripInputDto) => apiRequest<TripDetail>('/api/trips', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: TripInputDto) =>
    apiRequest<TripDetail>(`/api/trips/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  remove: (id: string) => apiRequest<void>(`/api/trips/${id}`, { method: 'DELETE' }),
  share: (id: string) => apiRequest<{ token: string }>(`/api/trips/${id}/share`, { method: 'POST' }),
  unshare: (id: string) => apiRequest<void>(`/api/trips/${id}/share`, { method: 'DELETE' }),
  invite: (id: string) => apiRequest<{ token: string; expiresAt: string }>(`/api/trips/${id}/invites`, { method: 'POST' }),
  removeMember: (id: string, memberId: string) =>
    apiRequest<void>(`/api/trips/${id}/members/${memberId}`, { method: 'DELETE' }),
  shared: (token: string) => apiRequest<SharedTrip>(`/api/shared/${encodeURIComponent(token)}`),
  previewInvite: (token: string) => apiRequest<InvitePreview>(`/api/invites/${encodeURIComponent(token)}`),
  acceptInvite: (token: string) =>
    apiRequest<{ tripId: string }>(`/api/invites/${encodeURIComponent(token)}/accept`, { method: 'POST' }),
}

export type Interest = 'culture' | 'nature' | 'food' | 'nightlife' | 'shopping' | 'family'
export type Pace = 'relaxed' | 'normal' | 'intense'

export interface ItineraryRequest {
  destinationId: string
  days: number
  interests: Interest[]
  pace: Pace
  lang: string
}

export interface ItinerarySuggestion {
  destination: string
  summary: string | null
  days: { title: string | null; stops: StopDto[] }[]
}

export const aiApi = {
  status: () => apiRequest<{ enabled: boolean }>('/api/ai/status'),
  itinerary: (request: ItineraryRequest) =>
    apiRequest<ItinerarySuggestion>('/api/ai/itinerary', { method: 'POST', body: JSON.stringify(request) }),
}
