import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { tripsApi, type InvitePreview } from '../lib/api'
import { fromTrip, snapshotOf } from '../lib/itinerary'
import { useAuth } from '../state/authContext'
import { useItinerary } from '../state/itineraryContext'

/** Someone opened an invite link to edit a trip with its owner. */
export default function InvitePage() {
  const { token = '' } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user, loading, googleEnabled, login } = useAuth()
  const { replace } = useItinerary()
  const [preview, setPreview] = useState<InvitePreview | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    tripsApi
      .previewInvite(token)
      .then(setPreview)
      .catch(() => setFailed(true))
  }, [token])

  const accept = async () => {
    setBusy(true)
    try {
      const { tripId } = await tripsApi.acceptInvite(token)
      const trip = await tripsApi.get(tripId)
      const itinerary = fromTrip(trip, { id: trip.id, version: trip.version, role: trip.role })
      replace({ ...itinerary, saved: { ...itinerary.saved!, snapshot: snapshotOf(itinerary) } })
      navigate('/planificar')
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <section className="page page--narrow">
      {failed && (
        <>
          <h1 className="page-title">{t('invite.failedTitle')}</h1>
          <p className="muted">{t('invite.failedText')}</p>
        </>
      )}
      {!failed && !preview && <p className="muted">{t('invite.loading')}</p>}
      {!failed && preview && (
        <>
          <p className="place-card-kind">{t('invite.kicker')}</p>
          <h1 className="page-title">{preview.tripTitle}</h1>
          <p>{t('invite.text', { name: preview.owner.name })}</p>
          {preview.expired ? (
            <p className="notice">{t('invite.expired')}</p>
          ) : loading ? null : user ? (
            <button type="button" className="btn btn-primary" onClick={accept} disabled={busy}>
              {t('invite.accept')}
            </button>
          ) : googleEnabled ? (
            <button type="button" className="btn btn-primary" onClick={() => login(`/invitacion/${token}`)}>
              {t('invite.signInToAccept')}
            </button>
          ) : (
            <p className="muted">{t('save.loginUnavailable')}</p>
          )}
        </>
      )}
    </section>
  )
}
