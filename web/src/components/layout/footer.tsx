import { Link, useRouteContext } from '@tanstack/react-router'
import { useLanguage } from '@/lib/i18n/language-context'

const LINK = 'inline-flex min-h-8 items-center text-white/75 underline-offset-4 transition-colors duration-150 hover:text-gold hover:underline'

export function Footer() {
  const { t } = useLanguage()
  const { session } = useRouteContext({ from: '__root__' })
  return (
    <footer data-fi-cover="" className="surface-dark relative border-t border-gold/20 text-sm">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr] md:py-14">
        <div className="sm:col-span-2 md:col-span-1">
          <Link to="/" className="font-display text-2xl font-bold text-gold">
            Studie<span className="text-white">4SU</span>
          </Link>
          <p className="mt-3 max-w-xs leading-relaxed text-sage">{t('footer.tagline')}</p>
        </div>

        <nav aria-label={t('footer.discover')}>
          <h2 className="font-display text-lg font-bold text-cream">{t('footer.discover')}</h2>
          <ul className="mt-3 flex flex-col gap-1">
            <li><Link to="/schools" className={LINK}>{t('nav.schools')}</Link></li>
            <li><Link to="/program-compare" className={LINK}>{t('nav.compare')}</Link></li>
            <li><Link to="/open-houses" className={LINK}>{t('nav.openHouses')}</Link></li>
            <li><Link to="/quiz" className={LINK}>{t('nav.quiz')}</Link></li>
          </ul>
        </nav>

        <nav aria-label="Studie4SU">
          <h2 className="font-display text-lg font-bold text-cream">Studie4SU</h2>
          <ul className="mt-3 flex flex-col gap-1">
            <li><Link to="/about" className={LINK}>{t('nav.about')}</Link></li>
            {session?.user ? (
              <>
                <li><Link to="/favorites" className={LINK}>{t('nav.favorites')}</Link></li>
                <li><Link to="/settings" className={LINK}>{t('nav.settings')}</Link></li>
              </>
            ) : (
              <li><Link to="/login" className={LINK}>{t('nav.login')}</Link></li>
            )}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <p className="container-page py-5 text-sage">
          © {new Date().getFullYear()} Studie4SU. {t('footer.rights')}.
        </p>
      </div>
    </footer>
  )
}
