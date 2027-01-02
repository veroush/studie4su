import { Link } from '@tanstack/react-router'

export interface BreadcrumbItem {
  label: string
  to?: string
  params?: Record<string, string>
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-sage">
        {items.map((item, i) => (
          <li key={item.label} className={`flex items-center gap-2 ${item.to ? '' : 'max-sm:hidden'}`}>
            {i > 0 && (
              <span aria-hidden="true" className="text-white/30">
                /
              </span>
            )}
            {item.to ? (
              <Link
                to={item.to}
                params={item.params}
                className="underline-offset-4 transition-colors duration-150 hover:text-gold hover:underline"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-cream">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
