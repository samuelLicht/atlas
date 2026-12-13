import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MapFocus, MapMarker } from '../components/map/WorldMap'
import PlaceCardView from '../components/places/PlaceCardView'
import PlaceSearch from '../components/search/PlaceSearch'
import { Link } from 'react-router-dom'
import { useItinerary } from '../state/itineraryContext'
import { ApiError, placesApi, type PlaceCard, type PlaceSummary } from '../lib/api'
import type { LngLat } from '../lib/geo'

const WorldMap = lazy(() => import('../components/map/WorldMap'))

type PanelState =
  | { status: 'idle' }
  | { status: 'loading'; point: LngLat | null }
  | { status: 'ready'; place: PlaceCard }
  | { status: 'error'; point: LngLat | null; message: string }

const zoomFor = (kind: string) =>
  ({ country: 4.5, region: 6.5, city: 11, town: 12.5, village: 13.5, poi: 15.5 })[kind] ?? 10

export default function ExplorePage() {
  const { t, i18n } = useTranslation()
  const [panel, setPanel] = useState<PanelState>({ status: 'idle' })
  const [nearby, setNearby] = useState<PlaceSummary[]>([])
  const [focus, setFocus] = useState<MapFocus | null>(null)
  const requestRef = useRef<AbortController | null>(null)
  const lang = i18n.language
  const { itinerary, activeDay, addStop } = useItinerary()
  const [addedId, setAddedId] = useState<string | null>(null)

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
    (id: string, point?: LngLat) => {
      const known = point ?? nearby.find((item) => item.id === id) ?? null
      const controller = startRequest()
      setPanel({ status: 'loading', point: known })
      placesApi
        .card(id, lang, controller.signal)
        .then((place) => {
          setPanel({ status: 'ready', place })
          setFocus({ lat: place.lat, lng: place.lng, zoom: zoomFor(place.kind) })
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          setPanel({ status: 'error', point: known, message: errorMessage(error) })
        })
    },
    [nearby, lang, errorMessage],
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

  const addToTrip = (place: PlaceCard) => {
    addStop({
      placeId: place.id,
      name: place.name,
      kind: place.kind,
      subtitle: place.kind === 'poi' ? place.address : place.country,
      lat: place.lat,
      lng: place.lng,
    })
    setAddedId(place.id)
  }

  const isInTrip = (id: string) => itinerary.days.some((day) => day.stops.some((stop) => stop.placeId === id))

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
    } else if ((panel.status === 'loading' || panel.status === 'error') && panel.point) {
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
        <PlaceSearch
          onSelect={(place) => {
            setNearby([])
            openPlace(place.id, place)
            setFocus({ lat: place.lat, lng: place.lng, zoom: zoomFor(place.kind) })
          }}
        />
        {panel.status === 'idle' && <p className="muted">{t('explore.hint')}</p>}
        {panel.status === 'loading' && <p className="muted">{t('explore.loading')}</p>}
        {panel.status === 'error' && <p className="muted">{panel.message}</p>}
        {panel.status === 'ready' && (
          <PlaceCardView
            place={panel.place}
            onShowNearby={() => showNearby(panel.place)}
            action={
              addedId === panel.place.id || isInTrip(panel.place.id) ? (
                <Link to="/planificar" className="btn btn-primary btn-small">
                  {t('explore.inTrip')}
                </Link>
              ) : (
                <button type="button" className="btn btn-primary btn-small" onClick={() => addToTrip(panel.place)}>
                  {t('explore.addToTrip', { number: activeDay + 1 })}
                </button>
              )
            }
          />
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
