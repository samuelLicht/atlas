import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const EarthScene = lazy(() => import('../components/landing/EarthScene'))

export default function LandingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const reducedMotion = usePrefersReducedMotion()
  const [zooming, setZooming] = useState(false)

  const startExploring = () => {
    if (reducedMotion) {
      navigate('/explorar')
      return
    }
    setZooming(true)
  }

  return (
    <div className={zooming ? 'landing landing--zooming' : 'landing'}>
      <section className="hero hero--space">
        <div className="hero-scene" aria-hidden="true">
          <Suspense fallback={<div className="hero-scene-fallback" />}>
            <EarthScene rotate={!reducedMotion} zooming={zooming} onZoomComplete={() => navigate('/explorar')} />
          </Suspense>
        </div>
        <div className="hero-copy">
          <p className="hero-kicker">{t('landing.kicker')}</p>
          <h1 className="hero-title">{t('landing.title')}</h1>
          <span className="hero-rule" aria-hidden="true" />
          <p className="hero-subtitle">{t('landing.subtitle')}</p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={startExploring} disabled={zooming}>
              {t('landing.cta')}
            </button>
            <Link to="/planificar" className="btn btn-ghost">
              {t('landing.secondary')}
            </Link>
          </div>
        </div>
        <a href="#about" className="hero-scroll" aria-label={t('landing.scroll')}>
          ↓
        </a>
      </section>

      <section id="about" className="about">
        <div className="about-copy">
          <span className="hero-rule" aria-hidden="true" />
          <h2 className="about-title">{t('landing.aboutTitle')}</h2>
          <p>{t('landing.aboutText')}</p>
        </div>
        <ul className="feature-list">
          {(['explore', 'plan', 'share'] as const).map((key) => (
            <li key={key} className="feature">
              <h3>{t(`landing.features.${key}.title`)}</h3>
              <p>{t(`landing.features.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
