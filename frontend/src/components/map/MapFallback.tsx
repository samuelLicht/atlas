import { useTranslation } from 'react-i18next'

/** Shown in place of the map when the browser can't draw it. */
export default function MapFallback() {
  const { t } = useTranslation()
  return (
    <div className="world-map world-map--loading map-fallback" role="note">
      <div className="map-fallback-card">
        <p className="map-fallback-title">{t('fallback.mapTitle')}</p>
        <p>{t('fallback.mapText')}</p>
      </div>
    </div>
  )
}
