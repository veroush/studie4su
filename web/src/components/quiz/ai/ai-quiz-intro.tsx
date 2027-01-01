import { useEffect, useState } from 'react'
import { Lock, ShieldCheck, Sparkles } from 'lucide-react'
import { Button } from '@/components/common/button'
import { Studi } from '@/components/common/studi'
import { AboutField } from '@/components/quiz/ai/about-field'
import { readAbout } from '@/components/quiz/ai/saved-about'
import { useLanguage } from '@/lib/i18n/language-context'

interface AiQuizIntroProps {
  /** `about` is empty when the student skipped the text. */
  onStart: (about: string) => void
  isPending: boolean
  /** Tells visitors that the start button takes them to the login page first. */
  needsLogin: boolean
}

export function AiQuizIntro({ onStart, isPending, needsLogin }: AiQuizIntroProps) {
  const { t } = useLanguage()
  const [about, setAbout] = useState('')

  // Back from the login page: what they typed is still there.
  useEffect(() => {
    const saved = readAbout()
    if (saved) setAbout(saved)
  }, [])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onStart(about.trim())
      }}
      className="rounded-2xl border border-cream-line bg-white p-6 shadow-lift md:p-9"
    >
      <div className="flex items-center gap-4">
        <Studi className="h-16 w-[4.5rem] md:h-20 md:w-[5.5rem]" />
        <h2 className="font-display text-2xl font-bold">{t('aiQuiz.introTitle')}</h2>
      </div>
      <p className="mt-3 text-lg leading-relaxed text-ink-muted">{t('aiQuiz.introText')}</p>
      <div className="mt-6">
        <AboutField
          label={t('aiQuiz.aboutLabel')}
          placeholder={t('aiQuiz.aboutPlaceholder')}
          value={about}
          onChange={setAbout}
          disabled={isPending}
        />
      </div>
      <p className="mt-3 flex items-start gap-3 rounded-xl bg-green-tint px-5 py-4 text-ink">
        <ShieldCheck size={20} className="mt-0.5 flex-shrink-0 text-green-deep" aria-hidden="true" />
        <span>
          {t('aiQuiz.introPrivacy')} {t('aiQuiz.aboutPrivacy')}
        </span>
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button type="submit" size="lg" loading={isPending} className="max-sm:w-full">
          {!isPending && <Sparkles size={18} aria-hidden="true" />}
          {isPending ? t('aiQuiz.thinking') : t('aiQuiz.start')}
        </Button>
        {needsLogin && (
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <Lock size={15} className="flex-shrink-0" aria-hidden="true" /> {t('aiQuiz.loginFirst')}
          </p>
        )}
      </div>
    </form>
  )
}
