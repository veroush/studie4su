import { createFileRoute } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import { Button } from "@/components/common/button"
import { EmptyState } from "@/components/common/empty-state"
import { LoadingState } from "@/components/common/loading-state"
import { PageHeader } from "@/components/common/page-header"
import { PageShell } from "@/components/layout/page-shell"
import { SchoolCard } from "@/components/schools/school-card"
import { NO_FILTERS, SchoolToolbar } from "@/components/schools/school-toolbar"
import { usePageTitle } from "@/hooks/use-page-title"
import { useLanguage } from "@/lib/i18n/language-context"
import { pageHead } from "@/lib/page-head"
import { schoolPlaces, schoolTypeLabel } from "@/lib/school"

export const Route = createFileRoute("/schools/")({
  head: () =>
    pageHead("Alle scholen", "Alle universiteiten en hbo-scholen in Suriname, met hun opleidingen, contactgegevens en open dagen."),
  component: SchoolsPage,
})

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

function SchoolsPage() {
  const { t, lang } = useLanguage()
  usePageTitle(`${t("schools.pageTitle")} ${t("schools.pageTitleHighlight")}`)
  const { data: schools, isLoading, isError } = useQuery({
    queryKey: ["schools"],
    queryFn: async (): Promise<School[]> => {
      const res = await fetch("/api/schools")
      if (!res.ok) throw new Error("Failed to fetch schools")
      return res.json()
    },
  })

  const [filters, setFilters] = useState(NO_FILTERS)

  const types = useMemo(() => {
    const unique = Array.from(new Set((schools ?? []).map((s) => s.type).filter(Boolean)))
    return unique.sort().map((type) => ({ value: type, label: schoolTypeLabel(type, t) }))
  }, [schools, t])

  // Every school has its own street address, so the filter works on the town.
  const places = useMemo(
    () => Array.from(new Set((schools ?? []).flatMap((s) => schoolPlaces(s.location)))).sort(),
    [schools],
  )

  const filtered = useMemo(() => {
    const term = filters.search.trim().toLowerCase()
    return (schools ?? []).filter((school) => {
      if (filters.type && school.type !== filters.type) return false
      if (filters.place && !schoolPlaces(school.location).includes(filters.place)) return false
      return !term || `${school.name} ${school.shortName ?? ""}`.toLowerCase().includes(term)
    })
  }, [schools, filters])

  return (
    <PageShell>
      <PageHeader
        title={t("schools.pageTitle")}
        highlight={t("schools.pageTitleHighlight")}
        subtitle={t("schools.pageDescription")}
        illustration={
          <>
            <img src="/img/scholen_stickman1.5.png" alt="" className="h-28 w-auto lg:h-32" />
            <img src="/img/scholen_stickman2.5.png" alt="" className="h-28 w-auto lg:h-32" />
          </>
        }
        overlap
      />

      <div className="container-page pb-20 md:pb-28">
        <div className="relative -mt-12">
          <SchoolToolbar value={filters} onChange={setFilters} types={types} places={places} />
        </div>

        {isLoading && <LoadingState variant="light" message={t("schools.loading")} />}

        {isError && (
          <EmptyState variant="light" title={t("schools.couldNotLoad")} description={t("common.tryAgainLater")} />
        )}

        {!isLoading && !isError && (
          <>
            <p role="status" className="mb-5 mt-8 text-ink-muted">
              <strong className="text-ink">{filtered.length}</strong>{" "}
              {t(filtered.length === 1 ? "schools.resultsFoundSuffixOne" : "schools.resultsFoundSuffixMany")}
            </p>

            {filtered.length === 0 ? (
              <EmptyState
                variant="light"
                title={t("schools.noResults")}
                description={t("schools.noResultsDesc")}
                action={
                  <Button variant="outline" onClick={() => setFilters(NO_FILTERS)}>
                    {t("schools.clearFilters")}
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((school) => (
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
                    description={(lang === "en" ? school.descriptionEn || school.description : school.description) || t("schools.defaultDescription")}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </PageShell>
  )
}
