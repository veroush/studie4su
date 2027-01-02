import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useRouteContext } from '@tanstack/react-router'
import { LayoutDashboard } from 'lucide-react'
import { ProfileDropdown } from './profile-dropdown'
import { MobileNav } from './mobile-nav'
import { LangToggle } from './lang-toggle'
import { useLanguage } from '@/lib/i18n/language-context'

export function Navbar() {
  const { session } = useRouteContext({ from: '__root__' })
  const { t } = useLanguage()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // Per-link fill: a circle grows from the middle of the text to the cell edges
  // ('in'); on exit a hole opens in the middle and widens to the edges ('out').
  const [fillState, setFillState] = useState<Record<string, 'idle' | 'in' | 'out'>>({})
  const setFill = (to: string, v: 'idle' | 'in' | 'out') =>
    setFillState((p) => (p[to] === v ? p : { ...p, [to]: v }))

  const NAV_LINKS = [
    { to: '/schools', label: t('nav.schools') },
    { to: '/quiz', label: t('nav.quiz') },
    { to: '/open-houses', label: t('nav.openHouses') },
    { to: '/about', label: t('nav.about') },
  ]

  return (
    <header className="sticky top-0 z-[100] bg-[var(--bg-dark)] border-b border-[var(--gold)]/20">
      <div className="max-w-[1280px] mx-auto px-6 h-[68px] flex items-center justify-between gap-4 relative">
        <Link to="/" className="font-display text-2xl text-[var(--gold)] whitespace-nowrap">
          Studie<span className="text-white">4SU</span>
        </Link>

        <nav className="hidden md:flex items-stretch gap-1.5 absolute left-1/2 -translate-x-1/2 h-11">
          {NAV_LINKS.map((link) => {
            const state = fillState[link.to] ?? 'idle'
            const isIn = state === 'in'
            return (
              <Link
                key={link.to}
                to={link.to}
                data-fill={state}
                onMouseEnter={() => setFill(link.to, 'in')}
                onMouseLeave={() => setFill(link.to, 'out')}
                onFocus={() => setFill(link.to, 'in')}
                onBlur={() => setFill(link.to, 'out')}
                className={`nav-cell relative flex items-center overflow-hidden rounded-xl px-5 text-sm font-medium transition-colors duration-700 motion-reduce:transition-none ${
                  isIn
                    ? 'text-[var(--bg-dark)]'
                    : 'text-white/75 data-[status=active]:text-[var(--gold)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="nav-fill"
                  onAnimationEnd={(e) => {
                    if (e.animationName === 'nav-out') setFill(link.to, 'idle')
                  }}
                />
                <span
                  className={`relative z-10 inline-block transition-transform duration-700 ease-out motion-reduce:transition-none ${
                    isIn ? 'scale-125 font-semibold' : 'scale-100'
                  }`}
                >
                  {link.label}
                </span>
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <LangToggle />

          {session?.user.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              aria-label="Admin View"
              title="Admin View"
              className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--gold)]/60 px-2.5 py-1.5 text-sm font-semibold text-[var(--gold)] transition-colors hover:bg-[var(--gold)] hover:text-[var(--bg-dark)]"
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              <span className="hidden xl:inline">Admin View</span>
            </Link>
          )}

          {session?.user ? (
            <ProfileDropdown user={session.user} compact={session.user.role === 'admin'} />
          ) : (
            <Link
              to="/login"
              className="bg-[var(--gold)] text-[var(--bg-dark)] rounded-lg px-4.5 py-2 text-sm font-semibold hover:opacity-85 transition-opacity"
            >
              {t('nav.login')}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open menu"
            className="md:hidden text-white p-1.5"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      <MobileNav
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        links={NAV_LINKS}
        session={session}
      />
    </header>
  )
}