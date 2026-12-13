import { distanceKm, greatCircle } from './geo'

describe('geo', () => {
  const bogota = { lng: -74.08, lat: 4.61 }
  const madrid = { lng: -3.7, lat: 40.42 }

  it('computes the distance between Bogotá and Madrid', () => {
    expect(distanceKm(bogota, madrid)).toBeGreaterThan(7900)
    expect(distanceKm(bogota, madrid)).toBeLessThan(8100)
  })

  it('starts and ends the great circle at the given points', () => {
    const line = greatCircle(bogota, madrid, 10)
    expect(line).toHaveLength(11)
    expect(line[0][0]).toBeCloseTo(bogota.lng, 4)
    expect(line[10][1]).toBeCloseTo(madrid.lat, 4)
  })

  it('keeps longitudes continuous across the antimeridian', () => {
    const line = greatCircle({ lng: 170, lat: 0 }, { lng: -170, lat: 0 }, 8)
    for (let i = 1; i < line.length; i++) {
      expect(Math.abs(line[i][0] - line[i - 1][0])).toBeLessThan(10)
    }
  })
})
