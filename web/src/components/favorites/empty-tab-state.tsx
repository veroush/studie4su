import { Link } from '@tanstack/react-router'
import { buttonClass } from '@/components/common/button'
import { EmptyState } from '@/components/common/empty-state'
import { useLanguage } from '@/lib/i18n/language-context'

type Tab = 'schools' | 'programs' | 'openhouses'

interface EmptyTabStateProps {
  tab: Tab
}

const KEY_PREFIX: Record<Tab, string> = {
  schools: 'emptySchools',
  programs: 'emptyPrograms',
  openhouses: 'emptyOpenHouses',
}

export function EmptyTabState({ tab }: EmptyTabStateProps) {
  const { t } = useLanguage()
  const prefix = KEY_PREFIX[tab]

  return (
    <EmptyState
      variant="light"
      title={t(`favorites.${prefix}Title`)}
      description={t(`favorites.${prefix}Description`)}
      action={
        <Link to={tab === 'openhouses' ? '/open-houses' : '/schools'} className={buttonClass({ variant: 'green' })}>
          {t(`favorites.${prefix}Cta`)}
        </Link>
      }
    />
  )
}
