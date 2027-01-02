import { useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { useQuery, useQueries } from '@tanstack/react-query'
import { getSession } from '@/lib/get-session'
import { Heart } from 'lucide-react'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { SegmentedControl } from '@/components/common/segmented-control'
import { FavProgramCard } from '@/components/favorites/fav-program-card'
import { EmptyTabState } from '@/components/favorites/empty-tab-state'
import { StudiScene } from '@/components/studi/studi-scene'
import { FavoriteButton } from '@/components/common/favorite-button'
import { PageShell } from '@/components/layout/page-shell'
import { EventLinkCard } from '@/components/open-houses/event-link-card'
import { SchoolCard } from '@/components/schools/school-card'
import { usePageTitle } from '@/hooks/use-page-title'
import { pageHead } from '@/lib/page-head'
import { useLanguage } from '@/lib/i18n/language-context'

export const Route = createFileRoute('/favorites')({
  beforeLoad: async () => {
    const session = await getSession()
    if (!session?.user) {
      throw redirect({ to: '/login', search: { redirect: '/favorites' } })
    }
  },
  head: () => pageHead('Mijn favorieten'),
  component: Favorites,
})

type Tab = 'schools' | 'programs' | 'openhouses'

interface FavoritesIds {
  schools: string[]
  programs: string[]
  openhouses: string[]
}

interface SchoolItem {
  id: string
  name: string
  shortName: string | null
  type: string
  location: string | null
  imageUrl: string | null
  description: string | null
  descriptionEn: string | null
  programs?: unknown[]
}

interface ProgramItem {
  id: string
  name: string
  cluster?: string | null
  duration?: string | null
  school?: { name: string } | null
}

interface OpenHouseItem {
  id: string
  title: string
  date: string
  isOnline: boolean
  location?: string | null
  school?: { name: string; shortName: string | null } | null
}

async function fetchJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url)
  if (!res.ok) return null
  return res.json()
}

function Favorites() {
  const { lang, t } = useLanguage()
  usePageTitle(`${t('favorites.titlePrefix')} ${t('favorites.titleHighlight')}`)
  const [tab, setTab] = useState<Tab>('schools')

  const { data: ids, isLoading: idsLoading } = useQuery({
    queryKey: ['favorites', 'me'],
    queryFn: () => fetchJson<FavoritesIds>('/api/favorites/me'),
  })

  // A heart on this page removes its item from the shared list, so it disappears right away.
  const schoolIds = ids?.schools ?? []
  const programIds = ids?.programs ?? []
  const openhouseIds = ids?.openhouses ?? []

  const schoolQueries = useQueries({
    queries: schoolIds.map((id) => ({
      queryKey: ['school', id],
      queryFn: () => fetchJson<SchoolItem>(`/api/schools/${id}`),
      enabled: Boolean(ids),
    })),
  })
  const programQueries = useQueries({
    queries: programIds.map((id) => ({
      queryKey: ['program', id],
      queryFn: () => fetchJson<ProgramItem>(`/api/programs/${id}`),
      enabled: Boolean(ids),
    })),
  })
  const openhouseQueries = useQueries({
    queries: openhouseIds.map((id) => ({
      queryKey: ['openhouse', id],
      queryFn: () => fetchJson<OpenHouseItem>(`/api/openhouses/${id}`),
      enabled: Boolean(ids),
    })),
  })

  const schools = schoolQueries.map((q) => q.data).filter((s): s is SchoolItem => Boolean(s))
  const programs = programQueries.map((q) => q.data).filter((p): p is ProgramItem => Boolean(p))
  const openhouses = openhouseQueries
    .map((q) => q.data)
    .filter((o): o is OpenHouseItem => Boolean(o))

  const counts = {
    schools: schoolIds.length,
    programs: programIds.length,
    openhouses: openhouseIds.length,
  }
  const total = counts.schools + counts.programs + counts.openhouses

  const detailsLoading =
    (tab === 'schools' && schoolQueries.some((q) => q.isLoading)) ||
    (tab === 'programs' && programQueries.some((q) => q.isLoading)) ||
    (tab === 'openhouses' && openhouseQueries.some((q) => q.isLoading))

  const loaded = !idsLoading && !detailsLoading
  const listed = { schools, programs, openhouses }[tab].length
  const loadFailed = loaded && (!ids || (counts[tab] > 0 && listed === 0))
  const showItems = loaded && !loadFailed

  return (
    <PageShell>
      <PageHeader
        title={t('favorites.titlePrefix')}
        highlight={t('favorites.titleHighlight')}
        subtitle={t('favorites.subtitle')}
        illustration={<StudiScene scene="paint" className="h-44 w-44" />}
        overlap
      >
        {ids && (
          <p className="flex items-center gap-2 font-semibold text-cream">
            <Heart size={18} className="text-gold" fill="currentColor" aria-hidden="true" />
            {total} {t('favorites.savedItems')}
          </p>
        )}
      </PageHeader>

      <div className="container-page pb-20 md:pb-28">
        <div className="relative -mt-12 mb-9 rounded-2xl border border-cream-line bg-white p-3 shadow-lift sm:w-fit sm:p-4">
          <SegmentedControl
            ariaLabel={t('favorites.ariaLabel')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'schools', label: t('favorites.tabSchools'), count: counts.schools },
              { value: 'programs', label: t('favorites.tabPrograms'), count: counts.programs },
              { value: 'openhouses', label: t('favorites.tabOpenHouses'), count: counts.openhouses },
            ]}
          />
        </div>

        {!loaded && <LoadingState variant="light" message={t('favorites.loading')} />}
        {loadFailed && (
          <EmptyState variant="light" scene="unplugged" title={t('favorites.loadError')} description={t('common.tryAgainLater')} />
        )}

        {showItems && tab === 'schools' && (
          schools.length === 0 ? (
            <EmptyTabState tab="schools" />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {schools.map((school) => (
                <SchoolCard
                  key={school.id}
                  school={{
                    id: school.id,
                    name: school.name,
                    shortName: school.shortName,
                    type: school.type,
                    location: school.location,
                    imageUrl: school.imageUrl,
                    programCount: school.programs?.length,
                  }}
                  description={
                    (lang === 'en' ? school.descriptionEn || school.description : school.description) ?? undefined
                  }
                />
              ))}
            </div>
          )
        )}

        {showItems && tab === 'programs' && (
          programs.length === 0 ? (
            <EmptyTabState tab="programs" />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {programs.map((program) => (
                <FavProgramCard key={program.id} program={program} />
              ))}
            </div>
          )
        )}

        {showItems && tab === 'openhouses' && (
          openhouses.length === 0 ? (
            <EmptyTabState tab="openhouses" />
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {openhouses.map((event) => (
                <EventLinkCard
                  key={event.id}
                  event={event}
                  title={event.school?.shortName ?? event.school?.name ?? event.title}
                  action={<FavoriteButton type="openhouse" itemId={event.id} variant="inline" />}
                />
              ))}
            </div>
          )
        )}
      </div>
    </PageShell>
  )
}
