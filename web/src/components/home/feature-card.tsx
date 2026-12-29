import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/language-context'

interface FeatureCardProps {
  icon: React.ReactNode
  title: string
  description: string
  to: string
  imageUrl: string
}

export function FeatureCard({ icon, title, description, to, imageUrl }: FeatureCardProps) {
  const { t } = useLanguage()
  return (
    <Link
      to={to}
      className="group flex flex-col overflow-hidden md:max-lg:last:col-span-2 rounded-2xl border border-white/10 bg-forest-raised transition-[border-color,box-shadow,translate] duration-250 hover:-translate-y-1 hover:border-gold/50 hover:shadow-overlay"
    >
      <div className="relative h-48 flex-shrink-0 overflow-hidden">
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="relative flex flex-1 flex-col p-6 pt-10">
        <span className="absolute -top-6 left-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gold text-forest">
          {icon}
        </span>
        <h3 className="font-display text-card font-bold text-cream">{title}</h3>
        <p className="mt-2 flex-1 leading-relaxed text-sage">{description}</p>
        <span className="mt-5 inline-flex items-center gap-2 font-semibold text-gold">
          {t('home.discoverMore')}
          <ArrowRight
            size={18}
            aria-hidden="true"
            className="transition-transform duration-250 group-hover:translate-x-1"
          />
        </span>
      </div>
    </Link>
  )
}
