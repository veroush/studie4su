import { Minus, Plus } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/language-context'

export interface Understood {
  /** false when Studi could not read the text (Gemini unavailable or too slow). */
  ok: boolean
  items: { id: string; positive: boolean; text: string; textEn: string }[]
}

/** What Studi took from the student's own words. */
export function AiUnderstood({ understood }: { understood: Understood }) {
  const { lang, t } = useLanguage()
  if (!understood.items.length) {
    return (
      <p aria-live="polite" className="mb-4 rounded-2xl border border-cream-line bg-white px-5 py-4 text-ink-muted">
        {t(understood.ok ? 'aiQuiz.understoodNone' : 'aiQuiz.understoodFailed')}
      </p>
    )
  }
  return (
    <div aria-live="polite" className="mb-4 rounded-2xl border border-cream-line bg-white px-5 py-4">
      <p className="font-semibold">{t('aiQuiz.understood')}</p>
      <ul className="mt-2.5 flex flex-wrap gap-2 text-sm">
        {understood.items.map((item) => {
          const Icon = item.positive ? Plus : Minus
          return (
            <li
              key={item.id}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                item.positive ? 'bg-green-tint text-green-deep' : 'bg-cream text-ink-muted'
              }`}
            >
              <Icon size={14} strokeWidth={3} className="flex-shrink-0" aria-hidden="true" />
              <span className="sr-only">{t(item.positive ? 'aiQuiz.likes' : 'aiQuiz.dislikes')}</span>
              {lang === 'en' ? item.textEn : item.text}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
