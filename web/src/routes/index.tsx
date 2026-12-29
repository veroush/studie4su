import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Calendar, GitCompareArrows, GraduationCap } from 'lucide-react'
import { Hero } from '@/components/home/hero'
import { FillLink } from '@/components/common/fill-link'
import { SectionHeader } from '@/components/common/section-header'
import { SchoolCard } from '@/components/schools/school-card'
import { EventLinkCard } from '@/components/open-houses/event-link-card'
import { LoadingState } from '@/components/common/loading-state'
import { EmptyState } from '@/components/common/empty-state'
import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'
import { FeatureCard } from '@/components/home/feature-card'
import { QuizBanner } from '@/components/home/quiz-banner'
import { Splash } from '@/components/home/splash'
import { isUpcoming } from '@/lib/event-date'

import { createIsomorphicFn } from '@tanstack/react-start'
import { FloatingIconsBackground } from '@/components/home/floating-icons-background'
import { useLanguage } from '@/lib/i18n/language-context'

const fetchSchools = createIsomorphicFn()
  .server(async () => {
    const { getSchoolsList } = await import('@/server/routes/schools')
    return getSchoolsList()
  })
  .client(async () => {
    const res = await fetch('/api/schools')
    if (!res.ok) throw new Error('Failed to fetch schools')
    return res.json()
  })

const fetchOpenHouses = createIsomorphicFn()
  .server(async () => {
    const { getOpenHousesList } = await import('@/server/routes/open-houses')
    return getOpenHousesList()
  })
  .client(async () => {
    const res = await fetch('/api/openhouses')
    if (!res.ok) throw new Error('Failed to fetch open houses')
    return res.json()
  })

export const Route = createFileRoute('/')({ component: Home })

// Same 3 pinned schools as v1's homepage.
const FEATURED_SCHOOL_IDS = ['school_adekus', 'school_ptc', 'school_fhr']
interface School {
  id: string
  name: string
  shortName: string | null
  type: string
  location: string | null
  imageUrl: string | null
  description: string | null
  descriptionEn: string | null
  _count: { programs: number }
}

interface OpenHouse {
  id: string
  title: string
  date: string
  location: string | null
  isOnline: boolean
  school: string
}

function Home() {
  const { lang, t } = useLanguage()
  const { data: schools, isLoading: schoolsLoading, isError: schoolsError } = useQuery({
    queryKey: ['schools'],
    queryFn: () => fetchSchools() as Promise<School[]>,
  })

  const { data: openHouses, isLoading: eventsLoading, isError: eventsError } = useQuery({
    queryKey: ['openhouses'],
    queryFn: () => fetchOpenHouses() as Promise<OpenHouse[]>,
  })

  const totalPrograms = schools?.reduce((sum, s) => sum + s._count.programs, 0) ?? 0

  const featuredSchools = FEATURED_SCHOOL_IDS
    .map((id) => schools?.find((s) => s.id === id))
    .filter((s): s is School => Boolean(s))

  const upcomingEvents = (openHouses ?? [])
    .filter((oh) => isUpcoming(oh.date))
    .slice(0, 4)

  return (
    <div>
      <Splash ready={!schoolsLoading && !eventsLoading} />

      <FloatingIconsBackground />

      <div className="relative z-10">
        <Navbar />

        <main id="content">
          <Hero
            stats={[
              { value: schools ? `${schools.length}` : '—', label: t('home.statSchools') },
              { value: schools ? `${totalPrograms}` : '—', label: t('home.statPrograms') },
              { value: '2 min', label: t('home.statQuiz') },
            ]}
          />

          <section className="pb-20 pt-4 md:pb-28">
            <div className="container-page">
              <SectionHeader heading={t('home.offerHeading')} />
              <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <FeatureCard
                  to="/schools"
                  icon={<GraduationCap size={22} aria-hidden="true" />}
                  title={t('home.feature1Title')}
                  description={t('home.feature1Desc')}
                  imageUrl="/img/school/igsr.jpg"
                />
                <FeatureCard
                  to="/program-compare"
                  icon={<GitCompareArrows size={22} aria-hidden="true" />}
                  title={t('home.feature2Title')}
                  description={t('home.feature2Desc')}
                  imageUrl="/img/school/fhr.jpg"
                />
                <FeatureCard
                  to="/open-houses"
                  icon={<Calendar size={22} aria-hidden="true" />}
                  title={t('home.feature3Title')}
                  description={t('home.feature3Desc')}
                  imageUrl="/img/school/unasat.jpg"
                />
              </div>
            </div>
          </section>

          <section data-fi-cover="" className="surface-light section-y">
            <div className="container-page">
              <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
                <SectionHeader
                  variant="light"
                  heading={t('home.featuredSchoolsHeading')}
                  description={t('home.featuredSchoolsDesc')}
                />
                <FillLink
                  to="/schools"
                  fillColor="#2d7a4f"
                  activeTextClassName="text-white!"
                  className="min-h-11 whitespace-nowrap rounded-lg border border-green/40 px-5 text-sm font-semibold text-green-deep"
                >
                  {t('home.allSchools')} <ArrowRight size={16} aria-hidden="true" />
                </FillLink>
              </div>

              {schoolsLoading && <LoadingState variant="light" message={t('common.loadingSchools')} />}
              {schoolsError && (
                <EmptyState
                  variant="light"
                  title={t('common.couldNotLoadSchools')}
                  description={t('common.tryAgainLater')}
                />
              )}
              {!schoolsLoading && !schoolsError && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {featuredSchools.map((school) => (
                    <SchoolCard
                      key={school.id}
                      school={{
                        id: school.id,
                        name: school.name,
                        shortName: school.shortName,
                        type: school.type,
                        location: school.location,
                        imageUrl: school.imageUrl,
                        programCount: school._count.programs,
                      }}
                      description={
                        (lang === 'en' ? school.descriptionEn || school.description : school.description) ?? undefined
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="section-y">
            <div className="container-page">
              <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
                <SectionHeader
                  heading={t('home.upcomingEventsHeading')}
                  description={t('home.upcomingEventsDesc')}
                />
                <FillLink
                  to="/open-houses"
                  activeTextClassName="text-forest!"
                  className="min-h-11 whitespace-nowrap rounded-lg border border-gold/50 px-5 text-sm font-semibold text-gold"
                >
                  {t('home.allEvents')} <ArrowRight size={16} aria-hidden="true" />
                </FillLink>
              </div>

              {eventsLoading && <LoadingState message={t('common.loadingEvents')} />}
              {eventsError && (
                <EmptyState title={t('common.couldNotLoadEvents')} description={t('common.tryAgainLater')} />
              )}
              {!eventsLoading && !eventsError && upcomingEvents.length === 0 && (
                <EmptyState
                  title={t('common.noUpcomingEvents')}
                  description={t('common.noUpcomingEventsDesc')}
                />
              )}
              {!eventsLoading && !eventsError && upcomingEvents.length > 0 && (
                <div className="grid gap-5 md:grid-cols-2">
                  {upcomingEvents.map((event) => (
                    <EventLinkCard key={event.id} surface="dark" event={event} title={event.school ?? event.title} />
                  ))}
                </div>
              )}
            </div>
          </section>

          <QuizBanner />
        </main>

        <Footer />
      </div>
    </div>
  )
}
