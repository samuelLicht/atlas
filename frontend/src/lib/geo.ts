export interface LngLat {
  lng: number
  lat: number
}

const toRad = (deg: number) => (deg * Math.PI) / 180
const toDeg = (rad: number) => (rad * 180) / Math.PI

/** Great-circle distance in kilometers (haversine). */
export function distanceKm(a: LngLat, b: LngLat): number {
  const R = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * Points along the great circle between two coordinates. Longitudes are unwrapped so the line
 * stays continuous when it crosses the antimeridian.
 */
export function greatCircle(a: LngLat, b: LngLat, segments = 64): [number, number][] {
  const lat1 = toRad(a.lat)
  const lng1 = toRad(a.lng)
  const lat2 = toRad(b.lat)
  const lng2 = toRad(b.lng)
  const d = distanceKm(a, b) / 6371
  if (d === 0) return [[a.lng, a.lat]]

  const points: [number, number][] = []
  let previousLng: number | null = null
  for (let i = 0; i <= segments; i++) {
    const f = i / segments
    const A = Math.sin((1 - f) * d) / Math.sin(d)
    const B = Math.sin(f * d) / Math.sin(d)
    const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2)
    const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2)
    const z = A * Math.sin(lat1) + B * Math.sin(lat2)
    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)))
    let lng = toDeg(Math.atan2(y, x))
    if (previousLng !== null) {
      while (lng - previousLng > 180) lng -= 360
      while (lng - previousLng < -180) lng += 360
    }
    previousLng = lng
    points.push([lng, lat])
  }
  return points
}
