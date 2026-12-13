import { useTranslation } from 'react-i18next'

export default function ExplorePage() {
  const { t } = useTranslation()
  return (
    <section className="page">
      <h1 className="page-title">{t('explore.title')}</h1>
    </section>
  )
}
