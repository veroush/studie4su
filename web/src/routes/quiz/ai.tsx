import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { getSession } from '@/lib/get-session'
import { useLanguage } from '@/lib/i18n/language-context'
import { Button, buttonClass } from '@/components/common/button'
import { LoadingState } from '@/components/common/loading-state'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { PageShell } from '@/components/layout/page-shell'
import { QuizHeader } from '@/components/quiz/quiz-header'
import { QuizNavRow } from '@/components/quiz/quiz-nav-row'
import { type RecommendationResult, RecommendationList } from '@/components/quiz/recommendation-card'
import { RetakeButton } from '@/components/quiz/retake-button'
import { usePageTitle } from '@/hooks/use-page-title'
import { pageHead } from '@/lib/page-head'
import { AiQuizIntro } from '@/components/quiz/ai/ai-quiz-intro'
import { AiQuizProgress } from '@/components/quiz/ai/ai-quiz-progress'
import { type AiQuestion, AiQuestionCard } from '@/components/quiz/ai/ai-question-card'
import {
  HEADER_ANIMATIONS,
  getQuizAnimationStep,
  preloadAnimationFrames,
  useLoopingFrameAnimator,
} from '@/hooks/use-header-stickman'

// Inloggen is hier alleen UX; de server (/api/ai/quiz/*) controleert zelf ook.
export const Route = createFileRoute('/quiz/ai')({
  beforeLoad: async () => {
    const session = await getSession()
    if (!session?.user) {
      throw redirect({ to: '/login', search: { redirect: '/quiz/ai' } })
    }
  },
  head: () => pageHead('AI-quiz met Studi'),
  component: AiQuizPage,
})

interface QuestionStep {
  token: string
  question: AiQuestion
  turn: number
  confidence: number
  canFinish: boolean
}

type AnswerResponse =
  | ({ status: 'question' } & QuestionStep)
  | { status: 'done'; summary: string; results: RecommendationResult[] }

type ErrorKind = 'quota' | 'expired' | 'error'

class ApiError extends Error {
  constructor(public kind: ErrorKind) {
    super(kind)
  }
}

async function callApi<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api/ai/quiz/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.status === 429) throw new ApiError('quota')
  if (res.status === 409 || res.status === 401) throw new ApiError('expired')
  if (!res.ok) throw new ApiError('error')
  return res.json()
}

function AiQuizPage() {
  const { lang, t } = useLanguage()
  usePageTitle(t('aiQuiz.title'))
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'results'>('intro')
  // Elke stap is een onveranderlijk token van de server; "Vorige" haalt simpelweg de vorige stap terug.
  const [steps, setSteps] = useState<QuestionStep[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [results, setResults] = useState<RecommendationResult[]>([])
  const [summary, setSummary] = useState('')
  const [error, setError] = useState<ErrorKind | null>(null)
  const [lastFinish, setLastFinish] = useState(false)

  const current = steps[steps.length - 1]
  const quizAnimator = useLoopingFrameAnimator(8)
  const resultsAnimator = useLoopingFrameAnimator(8)

  useEffect(() => {
    preloadAnimationFrames()
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: play() is niet stabiel (nieuwe functie per render); zelfde patroon als de traditionele quiz
  useEffect(() => {
    if (phase === 'results') resultsAnimator.play(HEADER_ANIMATIONS.celebrating)
    else quizAnimator.play(HEADER_ANIMATIONS[getQuizAnimationStep(Math.max(0, (current?.turn ?? 1) - 1)).key])
  }, [phase, current?.turn])

  const onError = (err: unknown) => setError(err instanceof ApiError ? err.kind : 'error')

  const startMutation = useMutation({
    mutationFn: () => callApi<QuestionStep>('start', { lang }),
    onMutate: () => setError(null),
    onSuccess: (data) => {
      setSteps([data])
      setSelected([])
      setPhase('quiz')
    },
    onError,
  })

  const answerMutation = useMutation({
    mutationFn: ({ finish }: { finish: boolean }) =>
      callApi<AnswerResponse>('answer', { token: current?.token, optionIds: selected, finish, lang }),
    onMutate: ({ finish }) => {
      setError(null)
      setLastFinish(finish)
    },
    onSuccess: (data) => {
      setSelected([])
      if (data.status === 'done') {
        setResults(data.results)
        setSummary(data.summary)
        setPhase('results')
        window.scrollTo({ top: 0 })
      } else {
        setSteps((s) => [...s, data])
      }
    },
    onError,
  })

  function restart() {
    setSteps([])
    setSelected([])
    setResults([])
    setSummary('')
    setError(null)
    setPhase('intro')
  }

  function goBack() {
    if (steps.length < 2) return
    setSteps((s) => s.slice(0, -1))
    setSelected([])
    setError(null)
  }

  const pending = startMutation.isPending || answerMutation.isPending

  const errorBox = error && (
    <div role="alert" className="rounded-2xl border border-cream-line bg-white shadow-lift">
      <EmptyState
        variant="light"
        title={t(`aiQuiz.${error}Title`)}
        description={t(`aiQuiz.${error}Desc`)}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            {error === 'error' && phase === 'quiz' && (
              <Button onClick={() => answerMutation.mutate({ finish: lastFinish })}>{t('aiQuiz.retry')}</Button>
            )}
            {error !== 'quota' && (
              <Button variant="outline" onClick={restart}>
                {t('aiQuiz.restart')}
              </Button>
            )}
            {error === 'quota' && (
              <Link to="/quiz/traditional" className={buttonClass({ variant: 'green' })}>
                {t('aiQuiz.toTraditional')}
              </Link>
            )}
          </div>
        }
      />
    </div>
  )

  if (phase === 'results') {
    return (
      <PageShell>
        <PageHeader
          title={t('aiQuiz.resultsTitle')}
          highlight={t('aiQuiz.resultsHighlight')}
          subtitle={summary}
          illustration={<img src={resultsAnimator.src} alt="" className="h-32 w-32 object-contain" />}
        />
        <div className="container-page py-10 md:py-14">
          {results.length === 0 ? (
            <EmptyState variant="light" title={t('quiz.noResultsTitle')} description={t('quiz.noResultsDesc')} />
          ) : (
            <RecommendationList results={results} />
          )}
          <RetakeButton onRetake={restart} />
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <QuizHeader title={t('aiQuiz.title')} subtitle={t('aiQuiz.subtitle')} frameSrc={quizAnimator.src}>
        {phase === 'quiz' && current && <AiQuizProgress turn={current.turn} confidence={current.confidence} />}
      </QuizHeader>

      <div className="relative mx-auto -mt-10 max-w-[56rem] px-5 pb-6 md:px-8 md:pb-20">
        {errorBox}

        {!error && phase === 'intro' && (
          <>
            <AiQuizIntro onStart={() => startMutation.mutate()} isPending={startMutation.isPending} />
            <p className="mt-6 text-center">
              <Link to="/quiz" className={buttonClass({ variant: 'quiet' })}>
                {t('aiQuiz.backToChooser')}
              </Link>
            </p>
          </>
        )}

        {!error && phase === 'quiz' && current && (
          <>
            {answerMutation.isPending && lastFinish ? (
              <div className="rounded-2xl border border-cream-line bg-white shadow-lift">
                <LoadingState variant="light" message={t('aiQuiz.loadingResults')} />
              </div>
            ) : (
              <div aria-busy={pending} className={pending ? 'opacity-60 transition-opacity duration-250' : undefined}>
                <AiQuestionCard question={current.question} lang={lang} selectedIds={selected} onChange={setSelected} />
              </div>
            )}
            {current.canFinish && (
              <div className="mt-4 text-center">
                <Button variant="quiet" onClick={() => answerMutation.mutate({ finish: true })} disabled={pending}>
                  {t('aiQuiz.finishNow')}
                </Button>
              </div>
            )}
            <QuizNavRow
              onPrev={goBack}
              onNext={() => answerMutation.mutate({ finish: false })}
              canGoPrev={steps.length > 1 && !pending}
              canGoNext={selected.length > 0 && !pending}
              isLast={answerMutation.isPending}
              isPending={answerMutation.isPending}
            />
          </>
        )}
      </div>
    </PageShell>
  )
}
