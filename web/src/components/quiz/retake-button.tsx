import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'

interface RetakeButtonProps {
  onRetake: () => void
}

export function RetakeButton({ onRetake }: RetakeButtonProps) {
  const { t } = useLanguage()
  return (
    <div className="mt-12 text-center">
      <Button variant="outline" size="lg" onClick={onRetake}>
        <RotateCcw size={18} aria-hidden="true" />
        {t('quiz.retake')}
      </Button>
    </div>
  )
}
