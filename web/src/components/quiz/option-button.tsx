import { Check } from 'lucide-react'

interface OptionButtonProps {
  label: string
  selected: boolean
  /** Square box for "choose several", round for "choose one". */
  multiple: boolean
  onClick: () => void
}

export function OptionButton({ label, selected, multiple, onClick }: OptionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-13 w-full items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left font-medium text-ink transition-colors duration-150 ${
        selected ? 'border-green bg-green-tint' : 'border-cream-line bg-white hover:border-green/45'
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 flex-shrink-0 items-center justify-center border-2 transition-colors duration-150 ${
          multiple ? 'rounded-md' : 'rounded-full'
        } ${selected ? 'border-green bg-green text-white' : 'border-ink-muted/45'}`}
      >
        {selected && (multiple ? <Check size={16} strokeWidth={3} /> : <span className="h-2.5 w-2.5 rounded-full bg-white" />)}
      </span>
      {label}
    </button>
  )
}
