import { QuestionCard } from '@/components/quiz/question-card'
import { useLanguage } from '@/lib/i18n/language-context'

// Every text comes in both languages, so switching language works halfway through the quiz.
export interface AiQuestion {
  id: string
  text: string
  textEn: string
  type: 'single'
  options: { id: string; text: string; textEn: string }[]
}

interface AiQuestionCardProps {
  question: AiQuestion
  /** The option that was just tapped, while the next question loads. */
  selectedId: string | null
  onAnswer: (optionId: string) => void
}

/** One tap answers the question; there is no separate "next" step. */
export function AiQuestionCard({ question, selectedId, onAnswer }: AiQuestionCardProps) {
  const { lang, t } = useLanguage()
  return (
    <QuestionCard
      question={lang === 'en' ? question.textEn : question.text}
      hint={t('aiQuiz.tapToAnswer')}
      options={question.options}
      lang={lang}
      multiple={false}
      // The five answers form a scale, so they read best from top to bottom.
      singleColumn={question.options.length <= 5}
      selectedAnswer={question.options.find((o) => o.id === selectedId)?.text}
      onToggle={(text) => {
        const option = question.options.find((o) => o.text === text)
        if (option) onAnswer(option.id)
      }}
    />
  )
}
