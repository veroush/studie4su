import { ProgressBar } from '@/components/quiz/progress-bar'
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
    <ProgressBar
      label={t('aiQuiz.questionLabel', { n: turn })}
      detail={t('aiQuiz.certainty', { pct })}
      value={pct}
    />
  )
}
