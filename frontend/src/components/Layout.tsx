import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AccountMenu from './AccountMenu'
import LanguageSwitcher from './LanguageSwitcher'

export default function Layout() {
  const { t } = useTranslation()
  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/explorar', label: t('nav.explore') },
    { to: '/planificar', label: t('nav.plan') },
    { to: '/viajes', label: t('nav.trips') },
  ]

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          atlas<span className="brand-dot">.</span>
        </NavLink>
        <nav className="topnav" aria-label="main">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="topnav-link">
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-actions">
          <LanguageSwitcher />
          <AccountMenu />
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
