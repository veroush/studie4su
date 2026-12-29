interface SettingsSectionProps {
  id: string
  title: string
  description?: string
  children: React.ReactNode
}

export function SettingsSection({ id, title, description, children }: SettingsSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 flex flex-col gap-4">
      <div className="mb-0">
        <h2 id={`${id}-title`} className="font-display text-2xl font-bold text-cream mb-1">
          {title}
        </h2>
        {description && <p className="text-sage">{description}</p>}
      </div>
      {children}
    </section>
  )
}

interface CardProps {
  variant?: 'default' | 'danger'
  children: React.ReactNode
}

export function Card({ variant = 'default', children }: CardProps) {
  return (
    <div
      className={`rounded-2xl overflow-hidden border ${
        variant === 'danger' ? 'border-danger-soft/30 bg-forest-raised' : 'border-white/10 bg-forest-raised'
      }`}
    >
      {children}
    </div>
  )
}

export function CardBlock({ children }: { children: React.ReactNode }) {
  return <div className="p-5 md:p-6">{children}</div>
}

export function CardDivider() {
  return <div className="h-px bg-white/[0.07]" />
}