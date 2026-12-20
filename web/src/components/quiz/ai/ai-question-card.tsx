import { QuestionCard } from '@/components/quiz/question-card'
import type { Language } from '@/lib/i18n/language-context'

export interface AiQuestion {
  id: string
  text: string
  type: 'single' | 'multiple'
  options: { id: string; text: string }[]
}

// De "weet ik niet"-optie die de server altijd toevoegt.
export const IDK_OPTION_ID = 'o0'

interface AiQuestionCardProps {
  question: AiQuestion
  lang: Language
  selectedIds: string[]
  onChange: (ids: string[]) => void
}

// Dunne laag om de bestaande QuestionCard: die werkt met optieteksten, de AI-quiz met optie-id's.
export function AiQuestionCard({ question, lang, selectedIds, onChange }: AiQuestionCardProps) {
  const multiple = question.type === 'multiple'
  const options = question.options.map((o) => ({ id: o.id, text: o.text, textEn: null }))
  const textOf = (id: string) => question.options.find((o) => o.id === id)?.text ?? ''
  const selected = multiple ? selectedIds.map(textOf) : textOf(selectedIds[0] ?? '') || undefined

  function toggle(optionText: string) {
    const id = question.options.find((o) => o.text === optionText)?.id
    if (!id) return
    if (!multiple) return onChange([id])
    if (selectedIds.includes(id)) return onChange(selectedIds.filter((x) => x !== id))
    // "Weet ik niet" sluit de andere keuzes uit, en andersom.
    if (id === IDK_OPTION_ID) return onChange([id])
    onChange([...selectedIds.filter((x) => x !== IDK_OPTION_ID), id])
  }

  return (
    <QuestionCard
      question={question.text}
      options={options}
      lang={lang}
      multiple={multiple}
      selectedAnswer={selected}
      onToggle={toggle}
    />
  )
}
