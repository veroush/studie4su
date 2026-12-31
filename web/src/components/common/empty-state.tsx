import { IllustrationTile } from '@/components/common/illustration-tile'
import { type SceneName, StudiScene } from '@/components/studi/studi-scene'

interface EmptyStateProps {
  title: string
  description?: string
  action?: React.ReactNode
  /** What Studi is doing: 'unplugged' when loading failed, 'search' when nothing was found. */
  scene?: SceneName
  /** The surface this sits on: 'dark' pages or 'light' pages. */
  variant?: 'dark' | 'light'
}

export function EmptyState({ title, description, action, scene = 'confused', variant = 'dark' }: EmptyStateProps) {
  const dark = variant === 'dark'
  const art = <StudiScene scene={scene} className="h-36 w-40" />

  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      {dark ? <IllustrationTile>{art}</IllustrationTile> : art}
      <h3 className={`mt-5 font-display text-2xl font-bold ${dark ? 'text-cream' : 'text-ink'}`}>{title}</h3>
      {description && (
        <p className={`mt-2 max-w-md leading-relaxed ${dark ? 'text-sage' : 'text-ink-muted'}`}>{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
