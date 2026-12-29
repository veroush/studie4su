import { Link } from '@tanstack/react-router'
import { School } from 'lucide-react'
import { Breadcrumb } from '@/components/common/breadcrumb'
import { ClusterBadge } from '@/components/common/cluster-badge'
import { CompareButton } from '@/components/common/compare-button'
import { FavoriteButton } from '@/components/common/favorite-button'
import { useLanguage } from '@/lib/i18n/language-context'

interface ProgramHeroProps {
  program: {
    id: string
    name: string
    cluster: string
  }
  school: {
    id: string
    name: string
    shortName: string | null
  } | null
  isComparing?: boolean
  onToggleCompare: () => void
}

export function ProgramHero({ program, school, isComparing = false, onToggleCompare }: ProgramHeroProps) {
  const { t } = useLanguage()
  return (
    <header className="surface-dark">
      <div className="container-page pb-12 pt-9 md:pb-16 md:pt-12">
        <Breadcrumb
          className="mb-5"
          items={[
            { label: t('schoolDetail.breadcrumb'), to: '/schools' },
            ...(school
              ? [{ label: school.shortName ?? school.name, to: '/schools/$schoolId', params: { schoolId: school.id } }]
              : []),
            { label: program.name },
          ]}
        />
        <ClusterBadge cluster={program.cluster} surface="dark" />
        <h1 className="mt-4 max-w-[22ch] font-display text-title font-bold text-cream">{program.name}</h1>
        {school && (
          <Link
            to="/schools/$schoolId"
            params={{ schoolId: school.id }}
            className="mt-4 inline-flex items-center gap-2.5 text-lg text-[#b9cdc0] underline-offset-4 transition-colors duration-150 hover:text-gold hover:underline"
          >
            <School size={20} className="flex-shrink-0 text-gold" aria-hidden="true" />
            {school.name}
          </Link>
        )}
        <div className="mt-8 flex items-center gap-3">
          <CompareButton selected={isComparing} onToggle={onToggleCompare} />
          <FavoriteButton type="program" itemId={program.id} variant="inline" />
        </div>
      </div>
    </header>
  )
}
