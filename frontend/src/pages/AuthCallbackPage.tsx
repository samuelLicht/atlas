import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { session } from '../lib/api'
import { RETURN_TO_KEY } from '../state/authContext'

/** Google sends the browser here with the session token in the URL fragment. */
export default function AuthCallbackPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token'))
  const failed = !token

  useEffect(() => {
    window.history.replaceState(null, '', window.location.pathname)
    if (!token) return
    session.set(token)
    let returnTo = '/viajes'
    try {
      returnTo = sessionStorage.getItem(RETURN_TO_KEY) || returnTo
      sessionStorage.removeItem(RETURN_TO_KEY)
    } catch {
      // Keep the default page.
    }
    navigate(returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/viajes', { replace: true })
  }, [navigate, token])

  return (
    <section className="page page--narrow">
      {failed ? (
        <>
          <h1 className="page-title">{t('auth.failedTitle')}</h1>
          <p className="muted">{t('auth.failedText')}</p>
          <Link to="/" className="btn btn-ghost">
            {t('auth.backHome')}
          </Link>
        </>
      ) : (
        <p className="muted">{t('auth.signingIn')}</p>
      )}
    </section>
  )
}
