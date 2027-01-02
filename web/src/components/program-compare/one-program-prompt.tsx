import { X } from 'lucide-react'
import { Button } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'
import { EmptySlotCard } from './empty-slot-card'
import type { CompareProgram } from './types'

interface OneProgramPromptProps {
  program: CompareProgram
  onRemove: () => void
  onAdd: () => void
}

export function OneProgramPrompt({ program, onRemove, onAdd }: OneProgramPromptProps) {
  const { t } = useLanguage()
  return (
    <div className="relative grid gap-6 md:grid-cols-2">
      <div className="flex flex-col items-start justify-center rounded-2xl border border-cream-line bg-white p-8">
        <h2 className="font-display text-2xl font-bold">{program.name}</h2>
        <p className="mt-2 text-ink-muted">{program.school}</p>
        <Button variant="quiet" onClick={onRemove} className="-ml-1 mt-4 px-1">
          <X size={16} aria-hidden="true" />
          {t('compare.removeShort')}
        </Button>
      </div>
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 z-10 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-cream bg-forest font-display font-bold text-gold md:flex"
      >
        VS
      </span>
      <EmptySlotCard title={t('compare.addSecond')} onClick={onAdd} />
    </div>
  )
}
