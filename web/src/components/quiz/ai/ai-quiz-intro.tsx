import { ShieldCheck, Sparkles } from 'lucide-react'
import { Button } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'

interface AiQuizIntroProps {
  onStart: () => void
  isPending: boolean
}

export function AiQuizIntro({ onStart, isPending }: AiQuizIntroProps) {
  const { t } = useLanguage()
  return (
    <div className="rounded-2xl border border-cream-line bg-white p-6 shadow-lift md:p-9">
      <h2 className="font-display text-2xl font-bold">{t('aiQuiz.introTitle')}</h2>
      <p className="mt-3 text-lg leading-relaxed text-ink-muted">{t('aiQuiz.introText')}</p>
      <p className="mt-5 flex items-start gap-3 rounded-xl bg-green-tint px-5 py-4 text-ink">
        <ShieldCheck size={20} className="mt-0.5 flex-shrink-0 text-green-deep" aria-hidden="true" />
        {t('aiQuiz.introPrivacy')}
      </p>
      <Button size="lg" onClick={onStart} loading={isPending} className="mt-7 max-sm:w-full">
        {!isPending && <Sparkles size={18} aria-hidden="true" />}
        {isPending ? t('aiQuiz.thinking') : t('aiQuiz.start')}
      </Button>
    </div>
  )
}
