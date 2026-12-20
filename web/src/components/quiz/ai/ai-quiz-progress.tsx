import { useLanguage } from '@/lib/i18n/language-context'

interface AiQuizProgressProps {
  turn: number
  confidence: number
}

// Het aantal vragen ligt niet vast, dus de balk toont hoe zeker Studi al is (0..1 van de server).
export function AiQuizProgress({ turn, confidence }: AiQuizProgressProps) {
  const { t } = useLanguage()
  const pct = Math.round(Math.max(0, Math.min(1, confidence)) * 100)

  return (
    <div className="mb-5">
      <div className="flex justify-between text-sm text-[#4b5563] mb-2">
        <span>{t('aiQuiz.questionLabel', { n: turn })}</span>
        <span>{t('aiQuiz.certainty', { pct })}</span>
      </div>
      <div
        className="h-3 bg-[#e5e7eb] rounded-full overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className="h-full bg-gradient-to-r from-[#16a34a] to-[#15803d] rounded-full transition-[width] duration-500"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
    </div>
  )
}
