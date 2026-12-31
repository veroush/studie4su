import { Link, createFileRoute, useNavigate, useRouteContext, useRouterState } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, List } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/common/button'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { SegmentedControl } from '@/components/common/segmented-control'
import { showToast } from '@/components/common/toast'
import { PageShell } from '@/components/layout/page-shell'
import { EventCard } from '@/components/open-houses/event-card'
import { CalendarView } from '@/components/open-houses/calendar-view'
import type { OpenHouseEvent } from '@/components/open-houses/types'
import { StudiScene } from '@/components/studi/studi-scene'
import { useFavoriteIds } from '@/hooks/use-favorite-ids'
import { usePageTitle } from '@/hooks/use-page-title'
import { isUpcoming } from '@/lib/event-date'
import { useLanguage } from '@/lib/i18n/language-context'
import { pageHead } from '@/lib/page-head'
import { openHousesQuery } from '@/lib/queries'

export const Route = createFileRoute('/open-houses/')({
  head: () => pageHead('Open dagen', 'Alle open dagen van scholen in Suriname. Bekijk de data en meld je aan.'),
  loader: ({ context: { queryClient } }) => {
    if (typeof window !== 'undefined') void queryClient.prefetchQuery(openHousesQuery)
  },
  component: OpenHousesPage,
})

function addToGoogleCalendar(event: OpenHouseEvent, titlePrefix: string, details: string) {
  const start = new Date(event.date)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const toGCal = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '')

  const url =
    'https://calendar.google.com/calendar/render' +
    '?action=TEMPLATE' +
    `&text=${encodeURIComponent(titlePrefix + event.school)}` +
    `&dates=${toGCal(start)}/${toGCal(end)}` +
    `&details=${encodeURIComponent(details)}` +
    `&location=${encodeURIComponent(event.location ?? '')}` +
    '&sf=true'

  window.open(url, '_blank', 'noopener,noreferrer')
}

function OpenHousesPage() {
  const { session } = useRouteContext({ from: '__root__' })
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { t } = useLanguage()
  usePageTitle(`${t('openHouses.pageTitle')} ${t('openHouses.pageTitleHighlight')}`)
  const { isFavorited } = useFavoriteIds()

  const {
    data: events,
    isLoading,
    isError,
  } = useQuery(openHousesQuery)

  const [filter, setFilter] = useState<'all' | 'upcoming' | 'saved'>('upcoming')
  const [view, setView] = useState<'list' | 'calendar'>('list')

  // Links from the homepage, a school or Favorites point at one event (#id).
  const hash = useRouterState({ select: (s) => s.location.hash })
  const linked = events?.find((e) => e.id === hash)
  const linkedId = linked?.id
  const linkedIsPast = linked ? !isUpcoming(linked.date) : false

  useEffect(() => {
    if (!linkedId) return
    setView('list')
    if (linkedIsPast) setFilter('all')
    const timer = setTimeout(() => document.getElementById(linkedId)?.scrollIntoView({ block: 'center' }), 100)
    return () => clearTimeout(timer)
  }, [linkedId, linkedIsPast])

  const registerMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/openhouses/${id}/register`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed to register')
      return res.json()
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['openhouses'] })
      const event = events?.find((e) => e.id === id)
      if (event) {
        showToast({ message: t('openHouses.registeredToast', { school: event.school }) })
        addToGoogleCalendar(event, t('openHouses.calendarEventTitlePrefix'), t('openHouses.addedViaStudie4su'))
      }
    },
    onError: () => showToast({ message: t('openHouses.actionFailed') }),
  })

  const unregisterMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/openhouses/${id}/register`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to unregister')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['openhouses'] })
      showToast({ message: t('openHouses.unregisteredToast') })
    },
    onError: () => showToast({ message: t('openHouses.actionFailed') }),
  })

  const filtered = useMemo(() => {
    if (!events) return []
    let list = events
    if (filter === 'upcoming') list = list.filter((e) => isUpcoming(e.date))
    if (filter === 'saved') list = list.filter((e) => isFavorited('openhouse', e.id))
    // The next open day first; past ones follow, most recent first.
    const next = list.filter((e) => isUpcoming(e.date)).sort((a, b) => a.date.localeCompare(b.date))
    const past = list.filter((e) => !isUpcoming(e.date)).sort((a, b) => b.date.localeCompare(a.date))
    return [...next, ...past]
  }, [events, filter, isFavorited])

  function handleRegisterToggle(event: OpenHouseEvent) {
    if (!session?.user) {
      navigate({ to: '/login', search: { redirect: `/open-houses#${event.id}` } })
      return
    }
    if (event.registered) {
      unregisterMutation.mutate(event.id)
    } else {
      registerMutation.mutate(event.id)
    }
  }

  const pendingId =
    (registerMutation.isPending && registerMutation.variables) ||
    (unregisterMutation.isPending && unregisterMutation.variables) ||
    undefined

  return (
    <PageShell>
      <PageHeader
        title={t('openHouses.pageTitle')}
        highlight={t('openHouses.pageTitleHighlight')}
        subtitle={t('openHouses.pageSubtitle')}
        illustration={<StudiScene scene="door" className="h-44 w-44" />}
        overlap
      >
        {!session?.user && (
          <p className="text-cream">
            <Link
              to="/login"
              search={{ redirect: '/open-houses' }}
              className="font-semibold text-gold underline underline-offset-4 hover:text-gold-light"
            >
              {t('openHouses.loginLink')}
            </Link>{' '}
            {t('openHouses.loginPrompt')}
          </p>
        )}
      </PageHeader>

      <div className="container-page pb-20 md:pb-28">
        <div className="relative -mt-12 mb-9 flex flex-col gap-3 rounded-2xl border border-cream-line bg-white p-4 shadow-lift sm:flex-row sm:justify-between md:p-5">
          <SegmentedControl
            ariaLabel={t('openHouses.filterAriaLabel')}
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'upcoming', label: t('openHouses.filterUpcoming') },
              { value: 'all', label: t('openHouses.filterAll') },
              { value: 'saved', label: t('openHouses.filterSaved') },
            ]}
          />
          <SegmentedControl
            ariaLabel={t('openHouses.viewAriaLabel')}
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: t('openHouses.viewList'), icon: <List size={16} aria-hidden="true" /> },
              { value: 'calendar', label: t('openHouses.viewCalendar'), icon: <Calendar size={16} aria-hidden="true" /> },
            ]}
          />
        </div>

        {isLoading && <LoadingState variant="light" message={t('openHouses.loading')} />}
        {isError && (
          <EmptyState
            variant="light"
            scene="unplugged"
            title={t('openHouses.couldNotLoad')}
            description={t('common.tryAgainLater')}
          />
        )}
        {!isLoading && !isError && filtered.length === 0 && (
          <EmptyState
            variant="light"
            scene="search"
            title={t(
              filter === 'upcoming'
                ? 'openHouses.noUpcoming'
                : filter === 'saved'
                  ? 'openHouses.noSaved'
                  : 'openHouses.noResults',
            )}
            description={t(filter === 'saved' ? 'openHouses.noSavedDesc' : 'openHouses.noUpcomingDesc')}
            action={
              filter !== 'all' &&
              (events ?? []).length > 0 && (
                <Button variant="outline" onClick={() => setFilter(filter === 'upcoming' ? 'all' : 'upcoming')}>
                  {t(filter === 'upcoming' ? 'openHouses.showPast' : 'openHouses.showUpcoming')}
                </Button>
              )
            }
          />
        )}

        {!isLoading && !isError && filtered.length > 0 && view === 'list' && (
          <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
            {filtered.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onRegisterToggle={() => handleRegisterToggle(event)}
                registerPending={pendingId === event.id}
                highlighted={linkedId === event.id}
              />
            ))}
          </div>
        )}

        {!isLoading && !isError && filtered.length > 0 && view === 'calendar' && (
          <CalendarView events={filtered} onRegisterToggle={handleRegisterToggle} pendingId={pendingId} />
        )}
      </div>
    </PageShell>
  )
}
