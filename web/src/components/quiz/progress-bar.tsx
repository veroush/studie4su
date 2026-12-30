interface ProgressBarProps {
  label: string
  /** Shown on the right, e.g. a percentage. */
  detail: string
  /** 0 to 100 */
  value: number
}

export function ProgressBar({ label, detail, value }: ProgressBarProps) {
  return (
    <div>
      <div className="mb-2 flex justify-between gap-4 text-sm font-medium text-cream">
        <span className="whitespace-nowrap">{label}</span>
        <span className="text-right text-sage">{detail}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="h-2 overflow-hidden rounded-full bg-white/15"
      >
        <div
          className="h-full rounded-full bg-gold transition-[width] duration-400 ease-out"
          style={{ width: `${Math.max(3, value)}%` }}
        />
      </div>
    </div>
  )
}
