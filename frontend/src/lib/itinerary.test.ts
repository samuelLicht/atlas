import {
  addDay,
  addStop,
  emptyItinerary,
  longJumps,
  moveStop,
  moveStopToDay,
  removeDay,
  routeGroups,
  stopCount,
  type NewStop,
} from './itinerary'

const tunja: NewStop = { placeId: 'wd:Q160894', name: 'Tunja', kind: 'city', lat: 5.535, lng: -73.367 }
const plaza: NewStop = { placeId: 'ga:plaza', name: 'Plaza de Bolívar', kind: 'poi', lat: 5.532, lng: -73.361 }
const madrid: NewStop = { placeId: 'wd:Q2807', name: 'Madrid', kind: 'city', lat: 40.4168, lng: -3.7038 }

describe('itinerary', () => {
  it('adds, moves and removes stops', () => {
    let trip = addStop(addStop(emptyItinerary(), 0, tunja), 0, plaza)
    expect(trip.days[0].stops.map((s) => s.name)).toEqual(['Tunja', 'Plaza de Bolívar'])

    trip = moveStop(trip, 0, trip.days[0].stops[1].key, -1)
    expect(trip.days[0].stops.map((s) => s.name)).toEqual(['Plaza de Bolívar', 'Tunja'])

    trip = moveStop(trip, 0, trip.days[0].stops[0].key, -1)
    expect(trip.days[0].stops[0].name).toBe('Plaza de Bolívar')
  })

  it('moves stops between days and keeps them when a day is removed', () => {
    let trip = addDay(addStop(addStop(emptyItinerary(), 0, tunja), 0, plaza))
    trip = moveStopToDay(trip, 0, trip.days[0].stops[1].key, 1)
    expect(trip.days[1].stops.map((s) => s.name)).toEqual(['Plaza de Bolívar'])

    trip = removeDay(trip, 1)
    expect(trip.days).toHaveLength(1)
    expect(stopCount(trip)).toBe(2)
  })

  it('separates far away stops into their own route groups', () => {
    let trip = emptyItinerary()
    for (const stop of [tunja, plaza, madrid]) trip = addStop(trip, 0, stop)

    expect(routeGroups(trip.days[0].stops).map((g) => g.length)).toEqual([2, 1])
    expect(longJumps(trip)).toHaveLength(1)
    expect(longJumps(trip)[0].to.name).toBe('Madrid')
  })
})
