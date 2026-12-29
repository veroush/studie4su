import { Check } from 'lucide-react'

interface SuccessStatePanelProps {
  title: string
  description?: string
  action?: React.ReactNode
}

export function SuccessStatePanel({ title, description, action }: SuccessStatePanelProps) {
  return (
    <div role="status" className="rounded-2xl border border-cream-line bg-white p-7">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-green-tint text-green-deep">
        <Check size={24} aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-display text-card font-bold">{title}</h2>
      {description && <p className="mt-1.5 leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
