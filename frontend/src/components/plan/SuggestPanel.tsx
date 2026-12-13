import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { aiApi, ApiError, type Interest, type ItinerarySuggestion, type Pace, type PlaceSummary } from '../../lib/api'
import { stopCount } from '../../lib/itinerary'
import { useAuth } from '../../state/authContext'
import { useItinerary } from '../../state/itineraryContext'
import PlaceSearch from '../search/PlaceSearch'

const INTERESTS: Interest[] = ['culture', 'nature', 'food', 'nightlife', 'shopping', 'family']
const PACES: Pace[] = ['relaxed', 'normal', 'intense']

type RunState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; suggestion: ItinerarySuggestion }
  | { status: 'error'; message: string }

/** Asks for an itinerary built only from real places near a destination. */
export default function SuggestPanel() {
  const { t, i18n } = useTranslation()
  const { user, googleEnabled, login } = useAuth()
  const { itinerary, appendDays } = useItinerary()
  const [enabled, setEnabled] = useState(false)
  const [open, setOpen] = useState(false)
  const [destination, setDestination] = useState<PlaceSummary | null>(null)
  const [days, setDays] = useState(2)
  const [interests, setInterests] = useState<Interest[]>(['culture'])
  const [pace, setPace] = useState<Pace>('normal')
  const [run, setRun] = useState<RunState>({ status: 'idle' })

  useEffect(() => {
    aiApi
      .status()
      .then((status) => setEnabled(status.enabled))
      .catch(() => setEnabled(false))
  }, [])

  if (!enabled) return null

  const toggleInterest = (interest: Interest) =>
    setInterests((current) => (current.includes(interest) ? current.filter((i) => i !== interest) : [...current, interest]))

  const generate = async () => {
    if (!destination) return
    if (!user) {
      if (googleEnabled) login('/planificar')
      return
    }
    setRun({ status: 'loading' })
    try {
      const suggestion = await aiApi.itinerary({ destinationId: destination.id, days, interests, pace, lang: i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'es' })
      setRun({ status: 'ready', suggestion })
    } catch (error) {
      const message =
        error instanceof ApiError && [400, 429, 503].includes(error.status) ? error.message : t('suggest.error')
      setRun({ status: 'error', message })
    }
  }

  const use = (replaceAll: boolean) => {
    if (run.status !== 'ready') return
    if (replaceAll && stopCount(itinerary) > 0 && !window.confirm(t('suggest.replaceConfirm'))) return
    appendDays(
      run.suggestion.days.map((day) => ({
        stops: day.stops.map((stop) => ({ ...stop, note: stop.note ?? undefined })),
      })),
      replaceAll,
    )
    setRun({ status: 'idle' })
    setOpen(false)
  }

  return (
    <section className="suggest-panel">
      <button type="button" className="btn btn-ghost btn-small suggest-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        ✦ {t('suggest.open')}
      </button>
      {open && (
        <div className="suggest-body">
          <p className="muted small">{t('suggest.help')}</p>
          {destination ? (
            <p className="suggest-destination">
              <strong>{destination.name}</strong>
              {destination.subtitle && <span className="muted"> · {destination.subtitle}</span>}{' '}
              <button type="button" className="link-button" onClick={() => setDestination(null)}>
                {t('suggest.change')}
              </button>
            </p>
          ) : (
            <PlaceSearch onSelect={setDestination} placeholder={t('suggest.destination')} />
          )}
          <label className="suggest-field">
            <span>{t('suggest.days')}</span>
            <input type="number" min={1} max={10} value={days} onChange={(e) => setDays(Math.min(10, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <div className="suggest-field">
            <span>{t('suggest.interests')}</span>
            <div className="chips">
              {INTERESTS.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  className={`chip${interests.includes(interest) ? ' is-active' : ''}`}
                  aria-pressed={interests.includes(interest)}
                  onClick={() => toggleInterest(interest)}
                >
                  {t(`suggest.interest.${interest}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="suggest-field">
            <span>{t('suggest.pace')}</span>
            <div className="segmented" role="radiogroup" aria-label={t('suggest.pace')}>
              {PACES.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={pace === option}
                  className={pace === option ? 'is-active' : undefined}
                  onClick={() => setPace(option)}
                >
                  {t(`suggest.paces.${option}`)}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-small"
            disabled={!destination || run.status === 'loading'}
            onClick={generate}
          >
            {run.status === 'loading' ? t('suggest.loading') : user ? t('suggest.generate') : t('suggest.signIn')}
          </button>
          {run.status === 'error' && <p className="notice">{run.message}</p>}
          {run.status === 'ready' && (
            <div className="suggest-result">
              {run.suggestion.summary && <p>{run.suggestion.summary}</p>}
              <ol className="suggest-days">
                {run.suggestion.days.map((day, index) => (
                  <li key={index}>
                    <strong>
                      {t('plan.day', { number: index + 1 })}
                      {day.title ? ` · ${day.title}` : ''}
                    </strong>
                    <ul>
                      {day.stops.map((stop) => (
                        <li key={stop.placeId}>
                          {stop.name}
                          {stop.note && <small> {stop.note}</small>}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
              <div className="place-card-actions">
                <button type="button" className="btn btn-primary btn-small" onClick={() => use(true)}>
                  {t('suggest.useReplace')}
                </button>
                {stopCount(itinerary) > 0 && (
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => use(false)}>
                    {t('suggest.useAppend')}
                  </button>
                )}
              </div>
              <p className="muted small">{t('suggest.disclaimer')}</p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
