import { Button } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'

interface ReplaceBannerProps {
  programName: string
  onCancel: () => void
}

export function ReplaceBanner({ programName, onCancel }: ReplaceBannerProps) {
  const { t } = useLanguage()
  return (
    <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gold px-6 py-5 text-forest">
      <div className="min-w-0">
        <strong className="block font-display text-card font-bold">{t('compare.fullTitle')}</strong>
        <p className="mt-1">{t('compare.fullDesc', { name: programName })}</p>
      </div>
      <Button variant="forest" onClick={onCancel}>
        {t('common.cancel')}
      </Button>
    </div>
  )
}
