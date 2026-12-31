import { Link, useRouteContext } from '@tanstack/react-router'
import { buttonClass } from '@/components/common/button'
import { StudiScene } from '@/components/studi/studi-scene'
import { useLanguage } from '@/lib/i18n/language-context'

interface AuthGateProps {
  children: React.ReactNode
  resumeTo: string
}

// Wraps quiz results — if the user isn't logged in, prompts them to
// log in and resume this exact step afterwards instead of the result.
export function AuthGate({ children, resumeTo }: AuthGateProps) {
  const { t } = useLanguage()
  const { session } = useRouteContext({ from: '__root__' })

  if (session?.user) return <>{children}</>

  return (
    <div className="px-5 py-12 md:py-20">
      <div
        role="status"
        className="mx-auto grid max-w-[56rem] overflow-hidden rounded-2xl border border-cream-line bg-white md:grid-cols-[20rem_1fr]"
      >
        <div className="flex items-end justify-center bg-cream px-6 pt-6">
          <StudiScene scene="celebrate" className="h-44 w-44 md:h-64 md:w-64" />
        </div>
        <div className="p-7 md:p-11">
          <h1 className="font-display text-section font-bold">{t('quiz.gateTitle')}</h1>
          <p className="mt-3 text-lg leading-relaxed text-ink-muted">{t('quiz.gateDesc')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/login"
              search={{ redirect: resumeTo }}
              className={buttonClass({ variant: 'green', size: 'lg', className: 'max-sm:w-full' })}
            >
              {t('quiz.toLogin')}
            </Link>
            <Link
              to="/login"
              search={{ redirect: resumeTo, mode: 'register' }}
              className={buttonClass({ variant: 'outline', size: 'lg', className: 'max-sm:w-full' })}
            >
              {t('quiz.toRegister')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
