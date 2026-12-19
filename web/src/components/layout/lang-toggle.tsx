import { useEffect, useRef, useState } from 'react'
import { useLanguage, type Language } from '@/lib/i18n/language-context'

// Keep in sync with the `lang-sweep` animation duration in styles.css.
const SWEEP_MS = 800

type Sweep = { dir: 'ltr' | 'rtl'; to: Language; key: number }

/**
 * Language button. Switching to Dutch sweeps a gold fill left → right,
 * switching to English sweeps it right → left. The label changes underneath
 * while the fill fully covers the button, so the text swap is never visible
 * as a pop.
 */
export function LangToggle() {
  const { lang, toggleLang, t } = useLanguage()
  const [shown, setShown] = useState<Language>(lang)
  const [sweep, setSweep] = useState<Sweep | null>(null)
  const timer = useRef<number | undefined>(undefined)

  // Follow language changes that did not come from a click (e.g. restoring
  // the saved language on page load) without animating.
  useEffect(() => {
    if (!sweep) setShown(lang)
  }, [lang, sweep])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function handleClick() {
    const next: Language = lang === 'nl' ? 'en' : 'nl'
    window.clearTimeout(timer.current)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(next)
    } else {
      setSweep((s) => ({ dir: next === 'nl' ? 'ltr' : 'rtl', to: next, key: (s?.key ?? 0) + 1 }))
      timer.current = window.setTimeout(() => setShown(next), SWEEP_MS / 2)
    }
    toggleLang()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={t('nav.toggleLanguage')}
      className="relative overflow-hidden min-w-[44px] border border-white/25 text-white/75 hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
    >
      <span className="block text-center">{shown.toUpperCase()}</span>
      {sweep && (
        <span
          key={sweep.key}
          aria-hidden="true"
          className="lang-sweep"
          data-dir={sweep.dir}
          onAnimationEnd={() => setSweep(null)}
        >
          {sweep.to.toUpperCase()}
        </span>
      )}
    </button>
  )
}