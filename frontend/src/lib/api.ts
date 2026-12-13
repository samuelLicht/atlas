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

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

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
  const response = await fetch(buildUrl(path, query), {
    credentials: 'include',
    ...rest,
    headers: { Accept: 'application/json', ...(rest.body ? { 'Content-Type': 'application/json' } : {}), ...headers },
  })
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
