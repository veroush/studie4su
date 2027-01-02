import { Link, createFileRoute } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import { buttonClass } from "@/components/common/button"
import { EmptyState } from "@/components/common/empty-state"
import { LoadingState } from "@/components/common/loading-state"
import { SectionHeader } from "@/components/common/section-header"
import { PageShell } from "@/components/layout/page-shell"
import { EventLinkCard } from "@/components/open-houses/event-link-card"
import { SchoolHero } from "@/components/schools/school-hero"
import { ProgramsSection } from "@/components/schools/programs-section"
import { ContactSidebar } from "@/components/schools/contact-sidebar"
import { usePageTitle } from "@/hooks/use-page-title"
import { formatEventDay, isUpcoming } from "@/lib/event-date"
import { useLanguage } from "@/lib/i18n/language-context"
import { pageHead } from "@/lib/page-head"
import { detailStaleTime } from "@/lib/queries"

export const Route = createFileRoute("/schools/$schoolId/")({
  head: () => pageHead("School"),
  component: SchoolDetailPage,
  validateSearch: (search: Record<string, unknown>): { compare?: string } => ({
    compare: typeof search.compare === "string" ? search.compare : undefined,
  }),
})

interface Program {
  id: string
  name: string
  description: string | null
  descriptionEn: string | null
  cluster: string
  duration: string | null
  levelRequired: string | null
  tuitionCost: string | null
  careers: string | null
}

interface SchoolDetail {
  id: string
  name: string
  shortName: string | null
  type: string
  website: string | null
  location: string | null
  imageUrl: string | null
  description: string | null
  descriptionEn: string | null
  email: string | null
  phone: string | null
  facebookUrl: string | null
  instagramUrl: string | null
  linkedinUrl: string | null
  youtubeUrl: string | null
  programs: Program[]
}

interface OpenHouseItem {
  id: string
  title: string
  date: string
  location: string | null
  isOnline: boolean
}

function SchoolDetailPage() {
  const { schoolId } = Route.useParams()
  const { compare } = Route.useSearch()
  const { lang, t } = useLanguage()
  const [compareSelectMode, setCompareSelectMode] = useState(false)
  const compareTriggeredRef = useRef(false)

  const {
    data: school,
    isLoading: schoolLoading,
    isError: schoolError,
  } = useQuery({
    queryKey: ["school", schoolId],
    staleTime: detailStaleTime,
    queryFn: async (): Promise<SchoolDetail> => {
      const res = await fetch(`/api/schools/${schoolId}`)
      if (!res.ok) throw new Error("Failed to fetch school")
      return res.json()
    },
  })

  // Deliberately a separate query from `school` above - matches v1's
  // school-detail.js, which fetches open houses independently and does
  // NOT block rendering the school if this call fails.
  const { data: openHouses } = useQuery({
    queryKey: ["openHouses", schoolId],
    queryFn: async (): Promise<OpenHouseItem[]> => {
      const res = await fetch(`/api/openhouses?schoolId=${schoolId}`)
      if (!res.ok) throw new Error("Failed to fetch open houses")
      return res.json()
    },
  })

  usePageTitle(school?.name)
  const description = lang === "en" ? school?.descriptionEn || school?.description : school?.description
  // The API lists every open day; on a school page only the next ones matter.
  const upcoming = (openHouses ?? []).filter((oh) => isUpcoming(oh.date))

  function handleCompareClick() {
    if (!school || school.programs.length === 0) return
    document.getElementById("programs-section")?.scrollIntoView({ behavior: "smooth", block: "start" })
    setTimeout(() => setCompareSelectMode(true), 400)
  }

  useEffect(() => {
    if (compare !== "1" || compareTriggeredRef.current || !school) return
    const timer = setTimeout(() => {
      compareTriggeredRef.current = true
      handleCompareClick()
    }, 600)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compare, school])

  return (
    <PageShell>
      {schoolLoading && <LoadingState variant="light" message={t("schoolDetail.loading")} />}

      {schoolError && (
        <EmptyState
          variant="light"
          scene="unplugged"
          title={t("schoolDetail.loadError")}
          description={t("common.tryAgainLater")}
          action={
            <Link to="/schools" className={buttonClass({ variant: "green" })}>
              {t("schoolDetail.backToSchools")}
            </Link>
          }
        />
      )}

      {!schoolLoading && !schoolError && school && (
        <>
          <SchoolHero
            school={{
              id: school.id,
              name: school.name,
              shortName: school.shortName,
              type: school.type,
              location: school.location,
              imageUrl: school.imageUrl,
              programCount: school.programs.length,
            }}
            onCompareClick={handleCompareClick}
          />

          <div className="container-page section-y grid items-start gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
            {description && (
              <section>
                <SectionHeader variant="light" heading={t("schoolDetail.about")} />
                <p className="mt-5 max-w-[44rem] whitespace-pre-line text-lg leading-relaxed text-ink-muted">
                  {description}
                </p>
              </section>
            )}
            <ContactSidebar
              website={school.website}
              email={school.email}
              phone={school.phone}
              socials={[
                { label: "Facebook", url: school.facebookUrl },
                { label: "Instagram", url: school.instagramUrl },
                { label: "LinkedIn", url: school.linkedinUrl },
                { label: "YouTube", url: school.youtubeUrl },
              ]}
            />
          </div>

          <ProgramsSection
            programs={school.programs}
            selectMode={compareSelectMode}
            onCancelSelect={() => setCompareSelectMode(false)}
          />

          <section className="container-page section-y">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeader
                variant="light"
                heading={t("schoolDetail.openHouses")}
                description={t(upcoming.length > 0 ? "schoolDetail.openHousesDesc" : "schoolDetail.noOpenHouses")}
              />
              <Link to="/open-houses" className={buttonClass({ variant: "outline" })}>
                {t("schoolDetail.allOpenHouses")}
              </Link>
            </div>
            {upcoming.length > 0 && (
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {upcoming.map((oh) => (
                  <EventLinkCard key={oh.id} event={oh} title={formatEventDay(oh.date, lang)} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </PageShell>
  )
}
