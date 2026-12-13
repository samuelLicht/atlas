import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MapBounds, MapLine, MapMarker } from '../components/map/WorldMap'
import DayList from '../components/plan/DayList'
import SavePanel from '../components/plan/SavePanel'
import SuggestPanel from '../components/plan/SuggestPanel'
import PlaceCardView from '../components/places/PlaceCardView'
import PlaceSearch from '../components/search/PlaceSearch'
import { useDayRoutes } from '../hooks/useDayRoutes'
import { placesApi, type PlaceCard, type PlaceSummary } from '../lib/api'
import { greatCircle } from '../lib/geo'
import { boundsOf, dayColor, longJumps, stopCount, type TravelMode } from '../lib/itinerary'
import { useItinerary } from '../state/itineraryContext'

const WorldMap = lazy(() => import('../components/map/WorldMap'))

const MODES: TravelMode[] = ['walking', 'cycling', 'driving']

const line = (coordinates: [number, number][], kind: 'route' | 'arc', color: string): MapLine => ({
  type: 'Feature',
  properties: { kind, color },
  geometry: { type: 'LineString', coordinates },
})

export default function PlanPage() {
  const { t, i18n } = useTranslation()
  const { itinerary, activeDay, setTitle, setMode, addStop, addDay, reset } = useItinerary()
  const routes = useDayRoutes(itinerary)
  const [preview, setPreview] = useState<PlaceCard | null>(null)
  const [bounds, setBounds] = useState<MapBounds | null>(() =>
    boundsOf(itinerary.days.flatMap((day) => day.stops)),
  )

  const allStops = useMemo(() => itinerary.days.flatMap((day) => day.stops), [itinerary.days])
  const lastStop = allStops[allStops.length - 1] ?? null

  const handleSelect = useCallback(
    (place: PlaceSummary) => {
      addStop({ placeId: place.id, name: place.name, kind: place.kind, subtitle: place.subtitle, lat: place.lat, lng: place.lng })
      setBounds(boundsOf([...allStops, place]))
    },
    [addStop, allStops],
  )

  const openPreview = useCallback(
    (placeId: string) => {
      placesApi
        .card(placeId, i18n.language)
        .then(setPreview)
        .catch(() => setPreview(null))
    },
    [i18n.language],
  )

  const markers = useMemo<MapMarker[]>(
    () =>
      itinerary.days.flatMap((day, dayIndex) =>
        day.stops.map((stop, stopIndex) => ({
          id: stop.placeId,
          lat: stop.lat,
          lng: stop.lng,
          label: stop.name,
          badge: String(stopIndex + 1),
          variant: 'stop' as const,
          color: dayColor(dayIndex),
        })),
      ),
    [itinerary.days],
  )

  const lines = useMemo<MapLine[]>(() => {
    const result: MapLine[] = []
    routes.forEach((route, dayIndex) => {
      const color = dayColor(dayIndex)
      route.paths.forEach((path) => result.push(line(path, 'route', color)))
      route.fallbacks.forEach((path) => result.push(line(path, 'arc', color)))
    })
    for (const jump of longJumps(itinerary)) {
      result.push(line(greatCircle(jump.from, jump.to), 'arc', dayColor(jump.dayIndex)))
    }
    return result
  }, [routes, itinerary])

  const total = stopCount(itinerary)

  return (
    <div className="explore plan">
      <Suspense fallback={<div className="world-map world-map--loading" />}>
        <WorldMap markers={markers} lines={lines} bounds={bounds} onMarkerClick={openPreview} />
      </Suspense>
      <aside className="side-panel plan-panel">
        <input
          className="plan-title-input"
          value={itinerary.title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t('plan.titlePlaceholder')}
          aria-label={t('plan.titleLabel')}
        />
        <PlaceSearch
          onSelect={handleSelect}
          bias={lastStop}
          placeholder={t('plan.searchPlaceholder', { number: activeDay + 1 })}
        />
        <div className="plan-toolbar">
          <div className="segmented" role="radiogroup" aria-label={t('plan.mode')}>
            {MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={itinerary.mode === mode}
                className={itinerary.mode === mode ? 'is-active' : undefined}
                onClick={() => setMode(mode)}
              >
                {t(`plan.modes.${mode}`)}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-small" onClick={addDay}>
            {t('plan.addDay')}
          </button>
        </div>
        <SavePanel />
        <SuggestPanel />
        {total === 0 && <p className="muted">{t('plan.intro')}</p>}
        <DayList routes={routes} onStopClick={openPreview} />
        {preview && (
          <div className="plan-preview">
            <button type="button" className="icon-button plan-preview-close" onClick={() => setPreview(null)} aria-label={t('plan.closePreview')}>
              ×
            </button>
            <PlaceCardView place={preview} />
          </div>
        )}
        {total > 0 && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              if (window.confirm(t('plan.resetConfirm'))) {
                reset()
                setPreview(null)
              }
            }}
          >
            {t('plan.reset')}
          </button>
        )}
        <p className="plan-footnote">{t('plan.routesCredit')}</p>
      </aside>
    </div>
  )
}
