import { useTranslation } from 'react-i18next'

export default function PlanPage() {
  const { t } = useTranslation()
  return (
    <section className="page">
      <h1 className="page-title">{t('plan.title')}</h1>
    </section>
  )
}
