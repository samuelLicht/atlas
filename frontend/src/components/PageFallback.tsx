import { useTranslation } from 'react-i18next'

export default function PageFallback() {
  const { t } = useTranslation()
  return (
    <div className="page-fallback" role="alert">
      <h1>{t('fallback.pageTitle')}</h1>
      <p>{t('fallback.pageText')}</p>
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
        {t('fallback.reload')}
      </button>
    </div>
  )
}
