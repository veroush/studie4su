import { useState } from 'react'
import { Button } from '@/components/common/button'
import { AboutField } from '@/components/quiz/ai/about-field'
import { useLanguage } from '@/lib/i18n/language-context'

interface AiRejectProps {
  onReject: (about: string) => void
  isPending: boolean
}

/** "Not for me": the student can say why, and the quiz continues without this program. */
export function AiReject({ onReject, isPending }: AiRejectProps) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [about, setAbout] = useState('')

  if (!open) {
    return (
      <div className="mt-8 border-t border-white/15 pt-6">
        <Button variant="outline-dark" onClick={() => setOpen(true)}>
          {t('aiQuiz.reject')}
        </Button>
      </div>
    )
  }
  return (
    <div className="mt-8 border-t border-white/15 pt-6">
      <AboutField
        variant="dark"
        label={t('aiQuiz.rejectWhy')}
        placeholder={t('aiQuiz.rejectPlaceholder')}
        value={about}
        onChange={setAbout}
        disabled={isPending}
      />
      <p className="mt-2 text-sm text-sage">{t('aiQuiz.aboutPrivacy')}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="gold" onClick={() => onReject(about.trim())} loading={isPending}>
          {t('aiQuiz.keepAsking')}
        </Button>
        <Button variant="outline-dark" onClick={() => setOpen(false)} disabled={isPending}>
          {t('aiQuiz.cancel')}
        </Button>
      </div>
    </div>
  )
}
