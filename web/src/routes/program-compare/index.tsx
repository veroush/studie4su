import { Link, createFileRoute, useNavigate, useBlocker, useRouter } from '@tanstack/react-router'
import { useQueries } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Button, buttonClass } from '@/components/common/button'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { PageShell } from '@/components/layout/page-shell'
import { ComparisonTable } from '@/components/program-compare/comparison-table'
import { EmptySlotCard } from '@/components/program-compare/empty-slot-card'
import { LeaveConfirmModal } from '@/components/program-compare/leave-confirm-modal'
import { OneProgramPrompt } from '@/components/program-compare/one-program-prompt'
import { ReplaceBanner } from '@/components/program-compare/replace-banner'
import type { CompareProgram } from '@/components/program-compare/types'
import { usePageTitle } from '@/hooks/use-page-title'
import { type Language, useLanguage } from '@/lib/i18n/language-context'
import { pageHead } from '@/lib/page-head'
import { detailStaleTime } from '@/lib/queries'

export const Route = createFileRoute('/program-compare/')({
  head: () => pageHead('Opleidingen vergelijken', 'Zet tot drie opleidingen in Suriname naast elkaar: duur, collegegeld, toelating en beroepen.'),
  component: ProgramComparePage,
  validateSearch: (search: Record<string, unknown>): { ids?: string; replace?: string } => ({
    ids: typeof search.ids === 'string' ? search.ids : undefined,
    replace: typeof search.replace === 'string' ? search.replace : undefined,
  }),
})

interface ProgramApi {
  id: string
  name: string
  description: string | null
  cluster: string
  duration: string | null
  levelRequired: string | null
  tuitionCost: string | null
  careers: string | null
  careersEn: string | null
  school: { id: string; name: string; shortName: string | null } | null
}

const MAX_SLOTS = 3
const STORAGE_KEY = 'program_compare'

function toCompareProgram(p: ProgramApi, lang: Language): CompareProgram {
  return {
    id: p.id,
    name: p.name,
    school: p.school?.shortName ?? p.school?.name ?? '—',
    duration: p.duration,
    levelRequired: p.levelRequired,
    tuitionCost: p.tuitionCost,
    careers: lang === 'en' ? p.careersEn || p.careers : p.careers,
  }
}

function readStoredIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

function writeStoredIds(ids: string[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
}

function ProgramComparePage() {
  const { ids: idsParam, replace: replaceParam } = Route.useSearch()
  const { lang, t } = useLanguage()
  usePageTitle(`${t('compare.titlePrefix')} ${t('compare.titleHighlight')}`)
  const navigate = useNavigate({ from: Route.fullPath })
  const router = useRouter()
  const [leaveTarget, setLeaveTarget] = useState<string | null>(null)
  const loggedSetRef = useRef<string | null>(null)
  const bypassBlockRef = useRef(false)

  const urlIds = (idsParam ?? '').split(',').map((id) => id.trim()).filter(Boolean)
  const replaceId = replaceParam ?? null
  const isReplacing = Boolean(replaceId && urlIds.includes(replaceId))

  // Fall back to localStorage on direct page load with no ?ids= at all,
  // matching v1's "URL wins, falls back to LS" behavior.
  useEffect(() => {
    if (idsParam !== undefined) return
    const stored = readStoredIds()
    if (stored.length > 0) {
      navigate({ search: { ids: stored.slice(0, MAX_SLOTS).join(',') }, replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep localStorage in sync with whatever's actually shown (only when
  // not mid-replace, since the pending id shouldn't be "confirmed" yet).
  useEffect(() => {
    if (isReplacing) return
    writeStoredIds(urlIds.slice(0, MAX_SLOTS))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsParam])

  // Block in-app navigation while 2+ programs are selected, offering the
  // shared LeaveConfirmModal instead of navigating immediately.
  const displayCount = isReplacing ? urlIds.length - 1 : urlIds.length
  useBlocker({
    shouldBlockFn: ({ current, next }) => {
      // Removing or replacing a program only changes ?ids=, that is not leaving.
      if (next.pathname === current.pathname) return false
      if (bypassBlockRef.current) {
        bypassBlockRef.current = false
        return false
      }
      if (displayCount < 2) return false
      const search = new URLSearchParams(next.search as Record<string, string>).toString()
      setLeaveTarget(next.pathname + (search && `?${search}`))
      return true
    },
    enableBeforeUnload: false,
  })

  const fetchIds = isReplacing ? urlIds : urlIds.slice(0, MAX_SLOTS)

  const results = useQueries({
    queries: fetchIds.map((id) => ({
      queryKey: ['program', id],
      staleTime: detailStaleTime,
      queryFn: async (): Promise<ProgramApi> => {
        const res = await fetch(`/api/programs/${id}`)
        if (!res.ok) throw new Error(`Failed to fetch program ${id}`)
        return res.json()
      },
    })),
  })

  const isLoading = fetchIds.length > 0 && results.some((r) => r.isLoading)
  const loadedById = new Map<string, ProgramApi>()
  results.forEach((r) => {
    if (r.data) loadedById.set(r.data.id, r.data)
  })

  const existingIds = isReplacing ? urlIds.filter((id) => id !== replaceId) : urlIds.slice(0, MAX_SLOTS)
  const existingPrograms = existingIds.map((id) => loadedById.get(id)).filter((p): p is ProgramApi => Boolean(p))
  const pendingProgram = isReplacing && replaceId ? loadedById.get(replaceId) ?? null : null

  const comparePrograms: CompareProgram[] = existingPrograms.map((p) => toCompareProgram(p, lang))

  useEffect(() => {
    if (comparePrograms.length < 2) return
    const ids = comparePrograms.map((p) => p.id).sort()
    const key = ids.join(',')
    if (loggedSetRef.current === key) return
    loggedSetRef.current = key
    fetch('/api/track/comparison', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ programIds: ids }),
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comparePrograms])

  function updateIds(nextIds: string[]) {
    navigate({ search: nextIds.length > 0 ? { ids: nextIds.join(',') } : {} })
  }

  function handleReset() {
    writeStoredIds([])
    updateIds([])
  }

  function handleAddSlot() {
    bypassBlockRef.current = true
    navigate({ to: '/schools' })
  }

  function handleCancelReplace() {
    updateIds(existingIds)
  }

  // While a replace is pending, "remove" on an existing program means
  // "swap this one for the pending program" — ReplaceBanner itself has
  // no per-program choice control, so this reuses the table's own
  // remove affordance for that purpose instead.
  function handleRemoveOrSwap(id: string) {
    if (isReplacing && replaceId) {
      const next = existingIds.filter((existingId) => existingId !== id).concat(replaceId)
      updateIds(next)
      return
    }
    updateIds(existingIds.filter((existingId) => existingId !== id))
  }

  function leave() {
    if (!leaveTarget) return
    bypassBlockRef.current = true
    router.history.push(leaveTarget)
    setLeaveTarget(null)
  }

  function handleLeaveConfirm() {
    writeStoredIds([])
    leave()
  }

  return (
    <PageShell>
      <PageHeader
        title={t('compare.titlePrefix')}
        highlight={t('compare.titleHighlight')}
        subtitle={t('compare.subtitle')}
        illustration={
          <>
            <img src="/img/school_compare_face1.png" alt="" className="h-28 w-auto" />
            <img src="/img/school_compare_face2.png" alt="" className="h-28 w-auto" />
          </>
        }
      />

      <div className="container-page py-10 md:py-14">
        {urlIds.length === 0 && (
          <EmptyState
            variant="light"
            title={t('compare.emptyTitle')}
            description={t('compare.emptyDesc')}
            action={
              <Link to="/schools" className={buttonClass({ variant: 'green' })}>
                {t('compare.browse')}
              </Link>
            }
          />
        )}

        {urlIds.length > 0 && isLoading && <LoadingState variant="light" message={t('compare.loading')} />}

        {urlIds.length > 0 && !isLoading && !pendingProgram && comparePrograms.length === 0 && (
          <EmptyState variant="light" scene="unplugged" title={t('compare.loadError')} description={t('common.tryAgainLater')} />
        )}

        {isReplacing && pendingProgram && (
          <ReplaceBanner programName={pendingProgram.name} onCancel={handleCancelReplace} />
        )}

        {!isLoading && comparePrograms.length === 1 && (
          <OneProgramPrompt program={comparePrograms[0]} onRemove={handleReset} onAdd={handleAddSlot} />
        )}

        {!isLoading && comparePrograms.length >= 2 && (
          <>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
              <div className="min-w-0 flex-1">
                <ComparisonTable programs={comparePrograms} onRemove={handleRemoveOrSwap} replacing={isReplacing} />
              </div>
              {comparePrograms.length < MAX_SLOTS && (
                <div className="flex lg:w-64 lg:shrink-0">
                  <EmptySlotCard title={t('compare.addAnother')} onClick={handleAddSlot} />
                </div>
              )}
            </div>

            <div className="mt-8 text-center">
              <Button variant="quiet" onClick={handleReset}>
                {t('compare.clear')}
              </Button>
            </div>
          </>
        )}
      </div>

      <LeaveConfirmModal
        open={leaveTarget !== null}
        onConfirm={handleLeaveConfirm}
        onCancel={leave}
        onDismiss={() => setLeaveTarget(null)}
      />
    </PageShell>
  )
}
