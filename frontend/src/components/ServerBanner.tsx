import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { serverStatus } from '../lib/serverStatus'

/** Tells people the free server is starting, so a slow first load doesn't look broken. */
export default function ServerBanner() {
  const { t } = useTranslation()
  const state = useSyncExternalStore(serverStatus.subscribe, serverStatus.get, serverStatus.get)
  if (state !== 'waking') return null
  return (
    <div className="server-banner" role="status">
      <span className="server-banner-dot" aria-hidden="true" />
      {t('server.waking')}
    </div>
  )
}
