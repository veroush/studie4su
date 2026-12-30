import { useEffect, useRef } from 'react'
import { OptionButton } from './option-button'
import { useLanguage } from '@/lib/i18n/language-context'
import type { Language } from '@/lib/i18n/language-context'

interface QuizOption {
  id: string
  text: string
  textEn: string | null
}

interface QuestionCardProps {
  question: string
  options: QuizOption[]
  lang: Language
  multiple: boolean
  selectedAnswer: string | string[] | undefined
  onToggle: (optionText: string) => void
  /** Replaces "select one option" under the question. */
  hint?: string
  /** Options below each other, also on wide screens. */
  singleColumn?: boolean
}

export function QuestionCard({
  question,
  options,
  lang,
  multiple,
  selectedAnswer,
  onToggle,
  hint,
  singleColumn = false,
}: QuestionCardProps) {
  const { t } = useLanguage()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shownQuestion = useRef(question)

  // A new question starts at its heading, also for screen readers and after scrolling down.
  useEffect(() => {
    if (shownQuestion.current === question) return
    shownQuestion.current = question
    const heading = headingRef.current
    if (!heading) return
    heading.focus({ preventScroll: true })
    if (heading.getBoundingClientRect().top < 90) window.scrollTo({ top: 0 })
  }, [question])

  return (
    <div className="rounded-2xl border border-cream-line bg-white p-5 shadow-lift md:p-9">
      <h2 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-bold outline-none md:text-[1.75rem]">
        {question}
      </h2>
      <p className="mb-5 mt-1.5 text-ink-muted">
        {hint ?? (multiple ? t('quiz.selectMultiple') : t('quiz.selectOne'))}
      </p>

      <div className={`grid gap-2.5 ${singleColumn ? '' : 'sm:grid-cols-2'}`}>
        {options.map((option) => {
          // Answers are stored/matched by the Dutch text (option.text) regardless of
          // display language, so selection state and onToggle always use option.text —
          // only the displayed label switches to textEn when available.
          const selected = multiple
            ? Array.isArray(selectedAnswer) && selectedAnswer.includes(option.text)
            : selectedAnswer === option.text
          const label = lang === 'en' && option.textEn ? option.textEn : option.text
          return (
            <OptionButton
              key={option.id}
              label={label}
              selected={selected}
              multiple={multiple}
              onClick={() => onToggle(option.text)}
            />
          )
        })}
      </div>
    </div>
  )
}