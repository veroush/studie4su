import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { buttonClass } from '@/components/common/button'
import { LoadingState } from '@/components/common/loading-state'
import { EmptyState } from '@/components/common/empty-state'
import { SectionHeader } from '@/components/common/section-header'
import { PageShell } from '@/components/layout/page-shell'
import { ProgramFacts } from '@/components/programs/program-facts'
import { ProgramHero } from '@/components/programs/program-hero'
import { usePageTitle } from '@/hooks/use-page-title'
import { useLanguage } from '@/lib/i18n/language-context'
import { pageHead } from '@/lib/page-head'
import { detailStaleTime } from '@/lib/queries'

export const Route = createFileRoute('/programs/$programId/')({
  head: () => pageHead('Opleiding'),
  component: ProgramDetail,
})

const MAX_SLOTS = 3
const STORAGE_KEY = 'program_compare'

interface ProgramApi {
  id: string
  name: string
  description: string | null
  descriptionEn: string | null
  cluster: string
  duration: string | null
  levelRequired: string | null
  tuitionCost: string | null
  careers: string | null
  careersEn: string | null
  school: { id: string; name: string; shortName: string | null; location: string | null; imageUrl?: string | null } | null
}

function readStoredIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

function ProgramDetail() {
  const { programId } = Route.useParams()
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const [isComparing, setIsComparing] = useState(false)

  useEffect(() => {
    setIsComparing(readStoredIds().includes(programId))
  }, [programId])

  const { data: program, isLoading, isError } = useQuery({
    queryKey: ['program', programId],
    staleTime: detailStaleTime,
    queryFn: async (): Promise<ProgramApi> => {
      const res = await fetch(`/api/programs/${programId}`)
      if (!res.ok) throw new Error('Failed to fetch program')
      return res.json()
    },
  })

  usePageTitle(program?.name)

  function handleToggleCompare() {
    const stored = readStoredIds()

    if (isComparing) {
      const next = stored.filter((id) => id !== programId)
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setIsComparing(false)
      return
    }

    if (stored.length < MAX_SLOTS) {
      const next = [...stored, programId]
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setIsComparing(true)
      navigate({ to: '/program-compare', search: { ids: next.join(',') } })
      return
    }

    // Already at 3 slots — hand off to the replace flow on the compare page
    // itself, same as ReplaceBanner expects (?ids=..existing..,newId&replace=newId).
    navigate({
      to: '/program-compare',
      search: { ids: [...stored, programId].join(','), replace: programId },
    })
  }

  const description = lang === 'en' ? program?.descriptionEn || program?.description : program?.description
  const careers = lang === 'en' ? program?.careersEn || program?.careers : program?.careers

  const careerList = (careers ?? '').split(',').map((c) => c.trim()).filter(Boolean)

  return (
    <PageShell>
      {isLoading && <LoadingState variant="light" message={t('program.loading')} />}
      {isError && (
        <EmptyState
          variant="light"
          scene="unplugged"
          title={t('program.loadError')}
          description={t('common.tryAgainLater')}
          action={
            <Link to="/schools" className={buttonClass({ variant: 'green' })}>
              {t('schoolDetail.backToSchools')}
            </Link>
          }
        />
      )}

      {program && (
        <>
          <ProgramHero
            program={{ id: program.id, name: program.name, cluster: program.cluster }}
            school={program.school}
            isComparing={isComparing}
            onToggleCompare={handleToggleCompare}
          />

          <div className="container-page section-y grid items-start gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16">
            <div className="flex max-w-[44rem] flex-col gap-12 max-lg:order-last">
              {description && (
                <section>
                  <SectionHeader variant="light" size="sm" heading={t('program.about')} />
                  <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-ink-muted">{description}</p>
                </section>
              )}
              {program.levelRequired && (
                <section>
                  <SectionHeader variant="light" size="sm" heading={t('program.requirements')} />
                  <p className="mt-4 whitespace-pre-line rounded-xl bg-green-tint px-6 py-5 text-lg leading-relaxed text-ink">
                    {program.levelRequired}
                  </p>
                </section>
              )}
              {careerList.length > 0 && (
                <section>
                  <SectionHeader variant="light" size="sm" heading={t('program.careers')} />
                  <ul className="mt-4 flex flex-wrap gap-2.5">
                    {careerList.map((career) => (
                      <li key={career} className="rounded-full bg-gold-tint px-4 py-2 font-medium text-gold-ink">
                        {career}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            <ProgramFacts duration={program.duration} tuitionCost={program.tuitionCost} school={program.school} />
          </div>
        </>
      )}
    </PageShell>
  )
}
