import { Link } from '@tanstack/react-router'
import { GitCompareArrows, Heart, LayoutDashboard, Settings } from 'lucide-react'
import { buttonClass } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'
import { LangToggle } from './lang-toggle'
import { NAV_LINKS } from './nav-links'

interface MobileNavProps {
  open: boolean
  onClose: () => void
  session: { user: { name: string; role?: string | null } } | null | undefined
}

const MAIN_ROW =
  'flex min-h-12 items-center border-l-2 border-transparent pl-4 font-display text-xl font-semibold text-cream data-[status=active]:border-gold data-[status=active]:text-gold'
const SUB_ROW =
  'flex min-h-12 items-center gap-3 pl-4 font-medium text-white/80 data-[status=active]:text-gold'

export function MobileNav({ open, onClose, session }: MobileNavProps) {
  const { t } = useLanguage()
  if (!open) return null

  return (
    <div className="lg:hidden">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-x-0 bottom-0 top-[68px] -z-10 animate-[fadeIn_.2s_ease] cursor-default bg-black/60"
      />
      <div
        id="mobile-nav"
        className="absolute inset-x-0 top-full max-h-[calc(100svh-68px)] animate-[fadeIn_.2s_ease] overflow-y-auto border-t border-white/10 bg-forest pb-6 pt-3 shadow-overlay"
      >
        <div className="container-page">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link key={link.to} to={link.to} onClick={onClose} className={MAIN_ROW}>
                {t(link.label)}
              </Link>
            ))}
          </nav>

          <div className="mt-3 border-t border-white/10 pt-3">
            <Link to="/program-compare" onClick={onClose} className={SUB_ROW}>
              <GitCompareArrows size={18} aria-hidden="true" className="text-gold" />
              {t('nav.compare')}
            </Link>
            {session?.user && (
              <>
                {session.user.role === 'admin' && (
                  <Link to="/admin/dashboard" onClick={onClose} className={SUB_ROW}>
                    <LayoutDashboard size={18} aria-hidden="true" className="text-gold" />
                    Admin View
                  </Link>
                )}
                <Link to="/favorites" onClick={onClose} className={SUB_ROW}>
                  <Heart size={18} aria-hidden="true" className="text-gold" />
                  {t('nav.favorites')}
                </Link>
                <Link to="/settings" onClick={onClose} className={SUB_ROW}>
                  <Settings size={18} aria-hidden="true" className="text-gold" />
                  {t('nav.settings')}
                </Link>
              </>
            )}
          </div>

          <div className="mt-3 flex min-h-12 items-center justify-between border-t border-white/10 pl-4 pt-4 sm:hidden">
            <span className="font-medium text-white/80">{t('nav.language')}</span>
            <LangToggle />
          </div>

          {!session?.user && (
            <Link
              to="/login"
              onClick={onClose}
              className={buttonClass({ variant: 'gold', className: 'mt-4 w-full' })}
            >
              {t('nav.login')}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
