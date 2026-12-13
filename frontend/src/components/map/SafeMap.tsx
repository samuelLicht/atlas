import { lazy, Suspense, type ComponentProps } from 'react'
import { hasWebGL } from '../../lib/webgl'
import ErrorBoundary from '../ErrorBoundary'
import MapFallback from './MapFallback'

const WorldMap = lazy(() => import('./WorldMap'))

/** The world map, or a short explanation when this browser can't show it. */
export default function SafeMap(props: ComponentProps<typeof WorldMap>) {
  if (!hasWebGL()) return <MapFallback />
  return (
    <ErrorBoundary fallback={<MapFallback />}>
      <Suspense fallback={<div className="world-map world-map--loading" />}>
        <WorldMap {...props} />
      </Suspense>
    </ErrorBoundary>
  )
}
