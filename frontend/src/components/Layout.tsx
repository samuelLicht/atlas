import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AccountMenu from './AccountMenu'
import ErrorBoundary from './ErrorBoundary'
import LanguageSwitcher from './LanguageSwitcher'
import PageFallback from './PageFallback'
import ServerBanner from './ServerBanner'

export default function Layout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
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
      <ServerBanner />
      <main className="content">
        {/* Keyed by page so moving to another page clears a previous failure. */}
        <ErrorBoundary key={pathname} fallback={<PageFallback />}>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  )
}
