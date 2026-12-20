import { ShieldCheck, Sparkles } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/language-context'

interface AiQuizIntroProps {
  onStart: () => void
  isPending: boolean
}

export function AiQuizIntro({ onStart, isPending }: AiQuizIntroProps) {
  const { t } = useLanguage()
  return (
    <div className="bg-white rounded-2xl shadow-xl px-6 py-7 md:px-8 max-w-[46rem] mx-auto">
      <h2 className="flex items-center gap-2 text-xl md:text-2xl font-semibold text-[#111827] mb-3">
        <Sparkles size={22} className="text-[#ca8a04]" />
        {t('aiQuiz.introTitle')}
      </h2>
      <p className="text-[#374151] leading-relaxed mb-4">{t('aiQuiz.introText')}</p>
      <p className="flex items-start gap-2 text-sm text-[#6b7280] mb-6">
        <ShieldCheck size={18} className="flex-shrink-0 text-[#16a34a]" />
        {t('aiQuiz.introPrivacy')}
      </p>
      <button
        type="button"
        onClick={onStart}
        disabled={isPending}
        className="rounded-lg bg-gradient-to-r from-[#16a34a] to-[#15803d] px-6 py-2.5 text-base font-semibold text-white shadow-lg transition-colors disabled:opacity-60 disabled:cursor-wait enabled:hover:from-[#15803d] enabled:hover:to-[#166534]"
      >
        {isPending ? t('aiQuiz.thinking') : t('aiQuiz.start')}
      </button>
    </div>
  )
}
