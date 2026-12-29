import { IllustrationTile } from '@/components/common/illustration-tile'
import { useConfusedStickmanAnimation } from '@/hooks/use-state-animation'

interface EmptyStateProps {
  title: string
  description?: string
  action?: React.ReactNode
  /** Replaces the confused stickman. */
  icon?: React.ReactNode
  /** The surface this sits on: 'dark' pages or 'light' pages. */
  variant?: 'dark' | 'light'
}

export function EmptyState({ title, description, action, icon, variant = 'dark' }: EmptyStateProps) {
  const stickmanSrc = useConfusedStickmanAnimation(!icon)
  const dark = variant === 'dark'
  const art = icon ?? <img src={stickmanSrc} alt="" className="h-28 w-28 object-contain" />

  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      {dark ? <IllustrationTile>{art}</IllustrationTile> : <div aria-hidden="true">{art}</div>}
      <h3 className={`mt-5 font-display text-2xl font-bold ${dark ? 'text-cream' : 'text-ink'}`}>{title}</h3>
      {description && (
        <p className={`mt-2 max-w-md leading-relaxed ${dark ? 'text-sage' : 'text-ink-muted'}`}>{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
