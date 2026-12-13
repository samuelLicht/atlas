import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MapMarker } from '../components/map/WorldMap'
import type { LngLat } from '../lib/geo'

const WorldMap = lazy(() => import('../components/map/WorldMap'))

export default function ExplorePage() {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<LngLat | null>(null)

  const handleClick = useCallback((point: LngLat) => setSelected(point), [])

  const markers = useMemo<MapMarker[]>(
    () => (selected ? [{ id: 'selected', ...selected, variant: 'selected' }] : []),
    [selected],
  )

  return (
    <div className="explore">
      <Suspense fallback={<div className="world-map world-map--loading" />}>
        <WorldMap markers={markers} onMapClick={handleClick} />
      </Suspense>
      <aside className="side-panel">
        <h1 className="side-panel-title">{t('explore.title')}</h1>
        {selected ? (
          <p className="muted">
            {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
          </p>
        ) : (
          <p className="muted">{t('explore.hint')}</p>
        )}
      </aside>
    </div>
  )
}
