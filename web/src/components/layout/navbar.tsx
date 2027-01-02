import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useRouteContext } from '@tanstack/react-router'
import { LayoutDashboard, Menu, X } from 'lucide-react'
import { buttonClass } from '@/components/common/button'
import { Logo } from '@/components/common/logo'
import { ProfileDropdown } from './profile-dropdown'
import { MobileNav } from './mobile-nav'
import { LangToggle } from './lang-toggle'
import { NAV_LINKS } from './nav-links'
import { useLanguage } from '@/lib/i18n/language-context'

export function Navbar() {
  const { session } = useRouteContext({ from: '__root__' })
  const { t } = useLanguage()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // Per-link fill: a circle grows from the middle of the text to the cell edges
  // ('in'); on exit a hole opens in the middle and widens to the edges ('out').
  const [fillState, setFillState] = useState<Record<string, 'idle' | 'in' | 'out'>>({})
  const setFill = (to: string, v: 'idle' | 'in' | 'out') =>
    setFillState((p) => (p[to] === v ? p : { ...p, [to]: v }))

  useEffect(() => {
    if (!mobileNavOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMobileNavOpen(false)
      menuButtonRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileNavOpen])

  return (
    <header
      data-fi-cover=""
      className="sticky top-0 z-[100] border-b border-gold/20 bg-forest text-cream [--focus:var(--color-gold)]"
    >
      <a
        href="#content"
        className="fixed left-4 top-3 z-10 -translate-y-20 rounded-lg bg-gold px-5 py-2.5 font-semibold text-forest focus:translate-y-0"
      >
        {t('nav.skip')}
      </a>
      <div className="container-page flex h-[68px] items-center justify-between gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Logo className="justify-self-start" />

        <nav className="hidden h-full items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const state = fillState[link.to] ?? 'idle'
            return (
              <Link
                key={link.to}
                to={link.to}
                data-fill={state}
                onMouseEnter={() => setFill(link.to, 'in')}
                onMouseLeave={() => setFill(link.to, 'out')}
                className={`nav-cell relative flex h-11 items-center overflow-hidden rounded-lg px-5 text-[0.9375rem] font-medium transition-colors duration-200 ${
                  state === 'in' ? 'text-forest' : 'text-white/80 data-[status=active]:text-gold'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="nav-fill"
                  onAnimationEnd={(e) => {
                    if (e.animationName === 'nav-out') setFill(link.to, 'idle')
                  }}
                />
                <span className="relative z-10">{t(link.label)}</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-5 bottom-1.5 h-0.5 origin-left scale-x-0 rounded-full bg-gold transition-transform duration-250 [[data-status=active]>&]:scale-x-100"
                />
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2.5 justify-self-end">
          <div className="hidden sm:block">
            <LangToggle />
          </div>

          {session?.user.role === 'admin' && (
            <Link
              to="/admin/dashboard"
              aria-label="Admin View"
              title="Admin View"
              className={buttonClass({ variant: 'outline-dark', size: 'sm', className: 'whitespace-nowrap' })}
            >
              <LayoutDashboard size={16} aria-hidden="true" className="text-gold" />
              <span className="hidden xl:inline">Admin View</span>
            </Link>
          )}

          {session?.user ? (
            <ProfileDropdown user={session.user} />
          ) : (
            <Link to="/login" className={buttonClass({ variant: 'gold', size: 'sm' })}>
              {t('nav.login')}
            </Link>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav"
            aria-label={t(mobileNavOpen ? 'mobileNav.closeMenu' : 'nav.openMenu')}
            className="-mr-2.5 flex h-11 w-11 items-center justify-center rounded-lg text-white lg:hidden"
          >
            {mobileNavOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <MobileNav open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} session={session} />
    </header>
  )
}
