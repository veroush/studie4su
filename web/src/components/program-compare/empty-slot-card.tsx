import { Plus } from 'lucide-react'
import { buttonClass } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'

interface EmptySlotCardProps {
  title: string
  onClick: () => void
}

export function EmptySlotCard({ title, onClick }: EmptySlotCardProps) {
  const { t } = useLanguage()
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full flex-1 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-green/35 px-6 py-9 text-center transition-colors duration-150 hover:border-green hover:bg-green-tint/60"
    >
      <span className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-green-tint text-green-deep transition-colors duration-150 group-hover:bg-white">
        <Plus size={26} aria-hidden="true" />
      </span>
      <span className="font-display text-card font-bold text-ink">{title}</span>
      <span className="max-w-[16rem] text-sm leading-relaxed text-ink-muted">{t('compare.addDesc')}</span>
      <span className={buttonClass({ variant: 'green', className: 'mt-4 group-hover:bg-green-deep' })}>
        {t('compare.browse')}
      </span>
    </button>
  )
}
