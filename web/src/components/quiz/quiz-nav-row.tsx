import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'

interface QuizNavRowProps {
  onPrev: () => void
  onNext: () => void
  canGoPrev: boolean
  canGoNext: boolean
  isLast: boolean
  isPending: boolean
}

// On phones the row stays at the bottom of the screen, with room for Studi's button on the right.
export function QuizNavRow({ onPrev, onNext, canGoPrev, canGoNext, isLast, isPending }: QuizNavRowProps) {
  const { t } = useLanguage()
  return (
    <div className="mt-5 flex justify-between gap-3 max-md:sticky max-md:bottom-0 max-md:z-40 max-md:-mx-5 max-md:border-t max-md:border-cream-line max-md:bg-cream max-md:py-3 max-md:pl-5 max-md:pr-[5.75rem]">
      <Button
        variant="outline"
        size="lg"
        onClick={onPrev}
        disabled={!canGoPrev}
        aria-label={t('quiz.prev')}
        className="px-5!"
      >
        <ChevronLeft size={20} aria-hidden="true" />
        <span className="max-md:hidden">{t('quiz.prev')}</span>
      </Button>
      <Button size="lg" onClick={onNext} disabled={!canGoNext} loading={isPending} className="whitespace-nowrap max-md:flex-1 max-md:px-3!">
        {isLast ? (isPending ? t('quiz.pending') : t('quiz.viewResults')) : t('quiz.next')}
        {!isPending && <ChevronRight size={20} aria-hidden="true" />}
      </Button>
    </div>
  )
}
