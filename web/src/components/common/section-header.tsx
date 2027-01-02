interface SectionHeaderProps {
  heading: string
  description?: string
  /** The surface this sits on. */
  variant?: 'dark' | 'light'
  /** 'sm' for headings inside a page's text column. */
  size?: 'sm' | 'lg'
}

export function SectionHeader({ heading, description, variant = 'dark', size = 'lg' }: SectionHeaderProps) {
  const dark = variant === 'dark'
  return (
    <div>
      <h2 className={`font-display font-bold ${size === 'lg' ? 'text-section' : 'text-2xl md:text-[1.75rem]'} ${dark ? 'text-cream' : 'text-ink'}`}>{heading}</h2>
      {description && (
        <p className={`mt-2 max-w-[44rem] leading-relaxed ${dark ? 'text-sage' : 'text-ink-muted'}`}>{description}</p>
      )}
    </div>
  )
}
