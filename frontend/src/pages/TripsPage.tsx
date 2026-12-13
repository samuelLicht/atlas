import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { tripsApi, type TripSummary } from '../lib/api'
import { fromTrip, snapshotOf } from '../lib/itinerary'
import { useAuth } from '../state/authContext'
import { useItinerary } from '../state/itineraryContext'

type ListState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; trips: TripSummary[] }

export default function TripsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user, loading, googleEnabled, login } = useAuth()
  const { replace, reset } = useItinerary()
  const [state, setState] = useState<ListState>({ status: 'loading' })

  const load = useCallback(() => {
    tripsApi
      .list()
      .then((trips) => setState({ status: 'ready', trips }))
      .catch(() => setState({ status: 'error' }))
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const open = async (id: string) => {
    try {
      const trip = await tripsApi.get(id)
      const itinerary = fromTrip(trip, { id: trip.id, version: trip.version, role: trip.role })
      replace({ ...itinerary, saved: { ...itinerary.saved!, snapshot: snapshotOf(itinerary) } })
      navigate('/planificar')
    } catch {
      setState({ status: 'error' })
    }
  }

  const remove = async (trip: TripSummary) => {
    if (!window.confirm(t('trips.deleteConfirm', { title: trip.title }))) return
    try {
      await tripsApi.remove(trip.id)
      load()
    } catch {
      setState({ status: 'error' })
    }
  }

  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' })

  return (
    <section className="page">
      <div className="page-header">
        <h1 className="page-title">{t('trips.title')}</h1>
        {user && (
          <button
            type="button"
            className="btn btn-primary btn-small"
            onClick={() => {
              reset()
              navigate('/planificar')
            }}
          >
            {t('trips.new')}
          </button>
        )}
      </div>
      {loading && <p className="muted">{t('trips.loading')}</p>}
      {!loading && !user && (
        <div className="empty-state">
          <p>{t('trips.signedOut')}</p>
          {googleEnabled ? (
            <button type="button" className="btn btn-primary" onClick={() => login('/viajes')}>
              {t('auth.signInWithGoogle')}
            </button>
          ) : (
            <p className="muted">{t('save.loginUnavailable')}</p>
          )}
        </div>
      )}
      {user && state.status === 'loading' && <p className="muted">{t('trips.loading')}</p>}
      {user && state.status === 'error' && <p className="notice">{t('trips.error')}</p>}
      {user && state.status === 'ready' && state.trips.length === 0 && (
        <div className="empty-state">
          <p>{t('trips.empty')}</p>
        </div>
      )}
      {user && state.status === 'ready' && state.trips.length > 0 && (
        <ul className="trip-grid">
          {state.trips.map((trip) => (
            <li key={trip.id} className="trip-card">
              <button type="button" className="trip-card-open" onClick={() => open(trip.id)}>
                <span className="trip-card-title">{trip.title}</span>
                <span className="muted">
                  {t('trips.counts', { days: trip.dayCount, stops: trip.stopCount })}
                </span>
                <span className="muted small">
                  {trip.role === 'owner' ? t('trips.yours') : t('trips.sharedBy', { name: trip.owner.name })} ·{' '}
                  {t('trips.updated', { date: date.format(new Date(trip.updatedAt)) })}
                </span>
              </button>
              {trip.role === 'owner' && (
                <button type="button" className="link-button" onClick={() => remove(trip)}>
                  {t('trips.delete')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
