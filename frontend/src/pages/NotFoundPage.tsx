import { useTranslation } from 'react-i18next'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <section className="page">
      <p>{t('notFound')}</p>
    </section>
  )
}
