import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { getSession } from '@/lib/get-session'
import { useLanguage } from '@/lib/i18n/language-context'
import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'
import { LoadingState } from '@/components/common/loading-state'
import { EmptyState } from '@/components/common/empty-state'
import { AnimatedQuizHeader } from '@/components/quiz/animated-quiz-header'
import { QuizNavRow } from '@/components/quiz/quiz-nav-row'
import { RecommendationCard } from '@/components/quiz/recommendation-card'
import { RetakeButton } from '@/components/quiz/retake-button'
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
  component: AiQuizPage,
})

interface QuestionStep {
  token: string
  question: AiQuestion
  turn: number
  confidence: number
  canFinish: boolean
}

interface RecommendationResult {
  id: string
  title: string
  school: string
  schoolId: string
  description: string
  requiredLevel: string
  duration: string
  tuitionCost: string
  cluster: string
  match: number
  reasons: string[]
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

  const pageShell = (content: React.ReactNode) => (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="bg-gradient-to-br from-[#F3F4F6] via-[#eefbf3] to-[#fbecb8] flex-1 flex flex-col">
        <main
          className={`mx-auto w-full px-4 sm:px-6 flex-1 ${
            phase === 'results' ? 'max-w-[72rem] pt-12 pb-24' : 'max-w-[68rem] pt-6 pb-8'
          }`}
        >
          {content}
        </main>
      </div>
      <Footer />
    </div>
  )

  const errorBox = error && (
    <div role="alert" className="max-w-[46rem] mx-auto">
      <EmptyState
        variant="light"
        title={t(`aiQuiz.${error}Title`)}
        description={t(`aiQuiz.${error}Desc`)}
        action={
          <div className="flex flex-wrap justify-center gap-3 mt-2">
            {error === 'error' && phase === 'quiz' && (
              <button
                type="button"
                onClick={() => answerMutation.mutate({ finish: lastFinish })}
                className="rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-semibold px-5 py-2.5"
              >
                {t('aiQuiz.retry')}
              </button>
            )}
            {error !== 'quota' && (
              <button
                type="button"
                onClick={restart}
                className="rounded-lg border-2 border-[#16a34a] text-[#15803d] hover:bg-[#f0fdf4] text-sm font-semibold px-5 py-2.5"
              >
                {t('aiQuiz.restart')}
              </button>
            )}
            {error === 'quota' && (
              <Link
                to="/quiz/traditional"
                className="rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-semibold px-5 py-2.5"
              >
                {t('aiQuiz.toTraditional')}
              </Link>
            )}
          </div>
        }
      />
    </div>
  )

  if (phase === 'results') {
    return pageShell(
      <>
        <header className="text-center mb-12">
          <span className="inline-flex items-center gap-2 bg-[#dcfce7] text-[#166534] text-sm font-medium rounded-full px-4 py-2 mb-6">
            {t('aiQuiz.completedBadge')}
          </span>
          <AnimatedQuizHeader
            title={t('aiQuiz.resultsTitle')}
            subtitle={summary}
            stickmanSide="right"
            frameSrc={resultsAnimator.src}
          />
        </header>
        {results.length === 0 ? (
          <EmptyState variant="light" title={t('quiz.noResultsTitle')} description={t('quiz.noResultsDesc')} />
        ) : (
          <div className="flex flex-col gap-6">
            {results.map((rec, i) => (
              <RecommendationCard key={rec.id} rank={i + 1} result={rec} />
            ))}
          </div>
        )}
        <RetakeButton onRetake={restart} />
      </>,
    )
  }

  return pageShell(
    <>
      <AnimatedQuizHeader
        title={t('aiQuiz.title')}
        subtitle={t('aiQuiz.subtitle')}
        stickmanSide={getQuizAnimationStep(Math.max(0, (current?.turn ?? 1) - 1)).position}
        frameSrc={quizAnimator.src}
      />

      {errorBox}

      {!error && phase === 'intro' && (
        <>
          <AiQuizIntro onStart={() => startMutation.mutate()} isPending={startMutation.isPending} />
          <p className="text-center mt-6">
            <Link to="/quiz" className="text-sm text-[#15803d] hover:underline">
              {t('aiQuiz.backToChooser')}
            </Link>
          </p>
        </>
      )}

      {!error && phase === 'quiz' && current && (
        <>
          <AiQuizProgress turn={current.turn} confidence={current.confidence} />
          {answerMutation.isPending && lastFinish ? (
            <LoadingState message={t('aiQuiz.loadingResults')} />
          ) : (
            <div aria-busy={pending}>
              <AiQuestionCard question={current.question} lang={lang} selectedIds={selected} onChange={setSelected} />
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
          {current.canFinish && (
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => answerMutation.mutate({ finish: true })}
                disabled={pending}
                className="text-sm font-semibold text-[#15803d] hover:underline disabled:opacity-50"
              >
                {t('aiQuiz.finishNow')}
              </button>
            </div>
          )}
        </>
      )}
    </>,
  )
}
