import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MapFocus, MapMarker } from '../components/map/WorldMap'
import PlaceCardView from '../components/places/PlaceCardView'
import { ApiError, placesApi, type PlaceCard, type PlaceSummary } from '../lib/api'
import type { LngLat } from '../lib/geo'

const WorldMap = lazy(() => import('../components/map/WorldMap'))

type PanelState =
  | { status: 'idle' }
  | { status: 'loading'; point: LngLat }
  | { status: 'ready'; place: PlaceCard }
  | { status: 'error'; point: LngLat; message: string }

export default function ExplorePage() {
  const { t, i18n } = useTranslation()
  const [panel, setPanel] = useState<PanelState>({ status: 'idle' })
  const [nearby, setNearby] = useState<PlaceSummary[]>([])
  const [focus, setFocus] = useState<MapFocus | null>(null)
  const requestRef = useRef<AbortController | null>(null)
  const lang = i18n.language

  const startRequest = () => {
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    return controller
  }

  useEffect(() => () => requestRef.current?.abort(), [])

  const errorMessage = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.status === 404) return t('explore.nothingHere')
      return t('explore.error')
    },
    [t],
  )

  const handleMapClick = useCallback(
    (point: LngLat, zoom: number) => {
      const controller = startRequest()
      setPanel({ status: 'loading', point })
      setNearby([])
      placesApi
        .reverse(point.lat, point.lng, zoom, lang, controller.signal)
        .then((place) => setPanel({ status: 'ready', place }))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          setPanel({ status: 'error', point, message: errorMessage(error) })
        })
    },
    [lang, errorMessage],
  )

  const openPlace = useCallback(
    (id: string) => {
      const known = nearby.find((item) => item.id === id)
      const controller = startRequest()
      setPanel({ status: 'loading', point: known ?? { lat: 0, lng: 0 } })
      placesApi
        .card(id, lang, controller.signal)
        .then((place) => {
          setPanel({ status: 'ready', place })
          setFocus({ lat: place.lat, lng: place.lng, zoom: Math.max(14, focus?.zoom ?? 0) })
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          setPanel({ status: 'error', point: known ?? { lat: 0, lng: 0 }, message: errorMessage(error) })
        })
    },
    [nearby, lang, errorMessage, focus],
  )

  const showNearby = useCallback(
    (place: PlaceCard) => {
      const radius = place.kind === 'poi' ? 2000 : place.kind === 'city' ? 8000 : 5000
      placesApi
        .nearby(place.lat, place.lng, radius, lang)
        .then((items) => {
          setNearby(items)
          setFocus({ lat: place.lat, lng: place.lng, zoom: place.kind === 'poi' ? 14 : 12 })
        })
        .catch(() => setNearby([]))
    },
    [lang],
  )

  const markers = useMemo<MapMarker[]>(() => {
    const items: MapMarker[] = nearby.map((item) => ({
      id: item.id,
      lat: item.lat,
      lng: item.lng,
      label: item.name,
      variant: 'place',
    }))
    if (panel.status === 'ready') {
      items.push({ id: panel.place.id, lat: panel.place.lat, lng: panel.place.lng, label: panel.place.name, variant: 'selected' })
    } else if (panel.status === 'loading' || panel.status === 'error') {
      items.push({ id: 'selected', ...panel.point, variant: 'selected' })
    }
    return items
  }, [nearby, panel])

  return (
    <div className="explore">
      <Suspense fallback={<div className="world-map world-map--loading" />}>
        <WorldMap markers={markers} focus={focus} onMapClick={handleMapClick} onMarkerClick={openPlace} />
      </Suspense>
      <aside className="side-panel" aria-live="polite">
        <h1 className="side-panel-title">{t('explore.title')}</h1>
        {panel.status === 'idle' && <p className="muted">{t('explore.hint')}</p>}
        {panel.status === 'loading' && <p className="muted">{t('explore.loading')}</p>}
        {panel.status === 'error' && <p className="muted">{panel.message}</p>}
        {panel.status === 'ready' && (
          <PlaceCardView place={panel.place} onShowNearby={() => showNearby(panel.place)} />
        )}
        {nearby.length > 0 && (
          <section className="nearby-list">
            <h3>{t('explore.nearbyTitle', { count: nearby.length })}</h3>
            <ul>
              {nearby.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => openPlace(item.id)}>
                    <span>{item.name}</span>
                    {item.subtitle && <small>{item.subtitle}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  )
}
