import { useTranslation } from 'react-i18next'
import type { PlaceCard } from '../../lib/api'

interface PlaceCardViewProps {
  place: PlaceCard
  onShowNearby?: () => void
  action?: React.ReactNode
}

export default function PlaceCardView({ place, onShowNearby, action }: PlaceCardViewProps) {
  const { t, i18n } = useTranslation()
  const number = new Intl.NumberFormat(i18n.language)
  const date = place.updatedAt ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(place.updatedAt)) : null
  const kindLabel = t(`place.kind.${place.kind}`, { defaultValue: t('place.kind.place') })

  return (
    <article className="place-card">
      {place.imageUrl && <img className="place-card-image" src={place.imageUrl} alt="" loading="lazy" />}
      <p className="place-card-kind">
        {kindLabel}
        {place.country && place.kind !== 'country' ? ` · ${place.country}` : ''}
      </p>
      <h2 className="place-card-title">{place.name}</h2>
      {place.population ? (
        <p className="muted">{t('place.population', { value: number.format(place.population) })}</p>
      ) : null}
      {place.summary && <p className="place-card-summary">{place.summary}</p>}
      {place.address && place.kind === 'poi' && <p className="muted">{place.address}</p>}
      <div className="place-card-links">
        {place.wikivoyageUrl && (
          <a href={place.wikivoyageUrl} target="_blank" rel="noreferrer">
            {t('place.wikivoyage')}
          </a>
        )}
        {place.wikipediaUrl && (
          <a href={place.wikipediaUrl} target="_blank" rel="noreferrer">
            Wikipedia
          </a>
        )}
        {place.website && (
          <a href={place.website} target="_blank" rel="noreferrer">
            {t('place.website')}
          </a>
        )}
      </div>
      <div className="place-card-actions">
        {action}
        {onShowNearby && (
          <button type="button" className="btn btn-ghost" onClick={onShowNearby}>
            {t('place.nearby')}
          </button>
        )}
      </div>
      <p className="place-card-sources">
        {t('place.sources', { sources: place.sources.join(', ') || 'OpenStreetMap' })}
        {date ? ` · ${t('place.updated', { date })}` : ''}
        {' · '}
        <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">
          Powered by Geoapify
        </a>
      </p>
    </article>
  )
}
