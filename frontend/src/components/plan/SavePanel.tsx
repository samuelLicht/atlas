import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, tripsApi, type TripDetail } from '../../lib/api'
import { fromTrip, snapshotOf, toTripInput } from '../../lib/itinerary'
import { useAuth } from '../../state/authContext'
import { useItinerary } from '../../state/itineraryContext'
import SharePanel from './SharePanel'

type SaveState = { status: 'idle' | 'saving' | 'saved' } | { status: 'conflict' } | { status: 'error'; message: string }

export default function SavePanel() {
  const { t } = useTranslation()
  const { user, googleEnabled, login } = useAuth()
  const { itinerary, markSaved, replace } = useItinerary()
  const [state, setState] = useState<SaveState>({ status: 'idle' })
  const [detail, setDetail] = useState<TripDetail | null>(null)

  const saved = itinerary.saved
  const dirty = !saved || saved.snapshot !== snapshotOf(itinerary)

  const applySaved = (trip: TripDetail) => {
    setDetail(trip)
    markSaved({ id: trip.id, version: trip.version, role: trip.role, snapshot: snapshotOf(itinerary) })
  }

  const save = async () => {
    if (!user) {
      if (googleEnabled) login('/planificar')
      else setState({ status: 'error', message: t('save.loginUnavailable') })
      return
    }
    setState({ status: 'saving' })
    try {
      const input = toTripInput(itinerary)
      const trip = saved ? await tripsApi.update(saved.id, input) : await tripsApi.create(input)
      applySaved(trip)
      setState({ status: 'saved' })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setState({ status: 'conflict' })
      else if (error instanceof ApiError && error.status === 404 && saved) {
        setState({ status: 'error', message: t('save.notFound') })
      } else setState({ status: 'error', message: t('save.error') })
    }
  }

  const loadLatest = async () => {
    if (!saved) return
    try {
      const trip = await tripsApi.get(saved.id)
      const next = fromTrip(trip, { id: trip.id, version: trip.version, role: trip.role })
      replace({ ...next, saved: { ...next.saved!, snapshot: snapshotOf(next) } })
      setDetail(trip)
      setState({ status: 'idle' })
    } catch {
      setState({ status: 'error', message: t('save.error') })
    }
  }

  const label = !user ? t('save.signInToSave') : saved ? t('save.saveChanges') : t('save.save')

  return (
    <section className="save-panel">
      <div className="save-row">
        <button
          type="button"
          className="btn btn-primary btn-small"
          onClick={save}
          disabled={state.status === 'saving' || (Boolean(user) && Boolean(saved) && !dirty)}
        >
          {state.status === 'saving' ? t('save.saving') : label}
        </button>
        <span className="muted save-status" aria-live="polite">
          {state.status === 'saved' && !dirty && t('save.saved')}
          {saved && dirty && state.status !== 'saving' && t('save.unsaved')}
          {saved && !dirty && state.status !== 'saved' && t('save.upToDate')}
        </span>
      </div>
      {state.status === 'conflict' && (
        <p className="notice">
          {t('save.conflict')}{' '}
          <button type="button" className="link-button" onClick={loadLatest}>
            {t('save.loadLatest')}
          </button>
        </p>
      )}
      {state.status === 'error' && <p className="notice">{state.message}</p>}
      {user && saved && <SharePanel tripId={saved.id} role={saved.role} initial={detail} />}
    </section>
  )
}
