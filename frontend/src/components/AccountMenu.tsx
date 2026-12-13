import { useTranslation } from 'react-i18next'
import { useAuth } from '../state/authContext'

export default function AccountMenu() {
  const { t } = useTranslation()
  const { user, loading, googleEnabled, login, logout } = useAuth()

  if (loading) return null
  if (!user) {
    if (!googleEnabled) return null
    return (
      <button type="button" className="btn btn-ghost btn-small" onClick={() => login()}>
        {t('auth.signIn')}
      </button>
    )
  }
  return (
    <div className="account">
      {user.avatarUrl ? (
        <img className="avatar" src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
      ) : (
        <span className="avatar avatar--initial">{user.name.charAt(0).toUpperCase()}</span>
      )}
      <span className="account-name">{user.name.split(' ')[0]}</span>
      <button type="button" className="link-button" onClick={logout}>
        {t('auth.signOut')}
      </button>
    </div>
  )
}
