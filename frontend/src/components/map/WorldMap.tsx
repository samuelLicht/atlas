import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useEffect, useRef } from 'react'
import type { Feature, LineString } from 'geojson'
import type { LngLat } from '../../lib/geo'
import { MAP_STYLE_URL } from '../../lib/mapConfig'

// The bundled build can't find MapLibre's worker next to its own chunk,
// so point it at the copy that Vite emits.
maplibregl.setWorkerUrl(maplibreWorkerUrl)

export interface MapMarker extends LngLat {
  id: string
  label?: string
  /** Shown inside the marker, e.g. the stop number. */
  badge?: string
  variant?: 'stop' | 'place' | 'selected'
  /** Background color for stop markers, e.g. the color of its day. */
  color?: string
}

export type MapLine = Feature<LineString, { kind: 'route' | 'arc'; color?: string }>

/** [[west, south], [east, north]] */
export type MapBounds = [[number, number], [number, number]]

export interface MapFocus extends LngLat {
  zoom: number
}

interface WorldMapProps {
  markers?: MapMarker[]
  lines?: MapLine[]
  focus?: MapFocus | null
  /** When it changes, the map fits these bounds. */
  bounds?: MapBounds | null
  /** Called with the clicked point and the current zoom level. */
  onMapClick?: (point: LngLat, zoom: number) => void
  onMarkerClick?: (id: string) => void
  className?: string
}

const LINES_SOURCE = 'atlas-lines'
// Geoapify and openrouteservice ask for a visible credit wherever their data is shown.
const PROVIDER_ATTRIBUTION = [
  '<a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Powered by Geoapify</a>',
  '<a href="https://openrouteservice.org/" target="_blank" rel="noopener noreferrer">© openrouteservice.org by HeiGIT</a>',
]

export default function WorldMap({ markers = [], lines = [], focus, bounds, onMapClick, onMarkerClick, className }: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markerRefs = useRef<maplibregl.Marker[]>([])
  const clickRef = useRef(onMapClick)
  const markerClickRef = useRef(onMarkerClick)
  const linesRef = useRef(lines)

  useEffect(() => {
    clickRef.current = onMapClick
    markerClickRef.current = onMarkerClick
  }, [onMapClick, onMarkerClick])

  useEffect(() => {
    if (!containerRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE_URL,
      center: [-30, 15],
      zoom: 1.4,
      attributionControl: { compact: false, customAttribution: PROVIDER_ATTRIBUTION },
    })
    mapRef.current = map

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
    map.addControl(new maplibregl.GlobeControl(), 'top-right')

    map.on('style.load', () => {
      map.setProjection({ type: 'globe' })
      map.setSky({
        'sky-color': '#05070d',
        'horizon-color': '#1b3a5c',
        'fog-color': '#0c111c',
        'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
      })
      if (!map.getSource(LINES_SOURCE)) {
        map.addSource(LINES_SOURCE, {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: linesRef.current },
        })
        map.addLayer({
          id: 'atlas-arcs',
          type: 'line',
          source: LINES_SOURCE,
          filter: ['==', ['get', 'kind'], 'arc'],
          paint: { 'line-color': ['coalesce', ['get', 'color'], '#2dd4bf'], 'line-width': 2, 'line-dasharray': [2, 2], 'line-opacity': 0.9 },
        })
        map.addLayer({
          id: 'atlas-routes',
          type: 'line',
          source: LINES_SOURCE,
          filter: ['==', ['get', 'kind'], 'route'],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': ['coalesce', ['get', 'color'], '#14b8a6'], 'line-width': 4, 'line-opacity': 0.85 },
        })
      }
    })

    map.on('click', (event: MapMouseEvent) => {
      clickRef.current?.({ lng: event.lngLat.lng, lat: event.lngLat.lat }, map.getZoom())
    })

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    linesRef.current = lines
    const source = mapRef.current?.getSource(LINES_SOURCE) as GeoJSONSource | undefined
    source?.setData({ type: 'FeatureCollection', features: lines })
  }, [lines])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    markerRefs.current.forEach((marker) => marker.remove())
    markerRefs.current = markers.map((item) => {
      const element = document.createElement('button')
      element.type = 'button'
      element.className = `map-marker map-marker--${item.variant ?? 'place'}`
      element.textContent = item.badge ?? ''
      if (item.color) element.style.background = item.color
      if (item.label) {
        element.title = item.label
        element.setAttribute('aria-label', item.label)
      }
      element.addEventListener('click', (event) => {
        event.stopPropagation()
        markerClickRef.current?.(item.id)
      })
      return new maplibregl.Marker({ element }).setLngLat([item.lng, item.lat]).addTo(map)
    })
  }, [markers])

  useEffect(() => {
    if (!focus || !mapRef.current) return
    mapRef.current.flyTo({ center: [focus.lng, focus.lat], zoom: focus.zoom, speed: 1.2, essential: true })
  }, [focus])

  useEffect(() => {
    if (!bounds || !mapRef.current) return
    const [[west, south], [east, north]] = bounds
    if (west === east && south === north) {
      mapRef.current.flyTo({ center: [west, south], zoom: 13, essential: true })
      return
    }
    mapRef.current.fitBounds(bounds, { padding: 80, maxZoom: 15, duration: 1200 })
  }, [bounds])

  return <div ref={containerRef} className={className ?? 'world-map'} />
}
