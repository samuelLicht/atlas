import { useTranslation } from 'react-i18next'

export default function TripsPage() {
  const { t } = useTranslation()
  return (
    <section className="page">
      <h1 className="page-title">{t('trips.title')}</h1>
    </section>
  )
}
