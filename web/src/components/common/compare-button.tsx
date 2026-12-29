import { Check, GitCompareArrows } from "lucide-react"
import { Button } from "@/components/common/button"
import { useLanguage } from "@/lib/i18n/language-context"

interface CompareButtonProps {
  selected: boolean
  disabled?: boolean
  onToggle: () => void
  className?: string
}

export function CompareButton({ selected, disabled = false, onToggle, className }: CompareButtonProps) {
  const { t } = useLanguage()
  return (
    <Button variant="outline" onClick={onToggle} aria-pressed={selected} disabled={disabled} className={className}>
      {selected ? <Check size={16} aria-hidden="true" /> : <GitCompareArrows size={16} aria-hidden="true" />}
      {t(selected ? "compare.remove" : "compare.add")}
    </Button>
  )
}
