import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function LandingPage() {
  const { t } = useTranslation()
  return (
    <section className="hero">
      <p className="hero-kicker">{t('landing.kicker')}</p>
      <h1 className="hero-title">{t('landing.title')}</h1>
      <span className="hero-rule" aria-hidden="true" />
      <p className="hero-subtitle">{t('landing.subtitle')}</p>
      <div className="hero-actions">
        <Link to="/explorar" className="btn btn-primary">
          {t('landing.cta')}
        </Link>
        <Link to="/planificar" className="btn btn-ghost">
          {t('landing.secondary')}
        </Link>
      </div>
    </section>
  )
}
