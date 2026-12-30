import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getSession } from '@/lib/get-session'
import { useLanguage } from '@/lib/i18n/language-context'
import { Button, buttonClass } from '@/components/common/button'
import { LoadingState } from '@/components/common/loading-state'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { Studi } from '@/components/common/studi'
import { PageShell } from '@/components/layout/page-shell'
import { QuizHeader } from '@/components/quiz/quiz-header'
import { type RecommendationResult, RecommendationList } from '@/components/quiz/recommendation-card'
import { RetakeButton } from '@/components/quiz/retake-button'
import { usePageTitle } from '@/hooks/use-page-title'
import { pageHead } from '@/lib/page-head'
import { AiQuizIntro } from '@/components/quiz/ai/ai-quiz-intro'
import { AiQuizProgress } from '@/components/quiz/ai/ai-quiz-progress'
import { type AiQuestion, AiQuestionCard } from '@/components/quiz/ai/ai-question-card'
import { AiReject } from '@/components/quiz/ai/ai-reject'
import { AiUnderstood, type Understood } from '@/components/quiz/ai/ai-understood'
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
  remaining: number
  canFinish: boolean
  understood: Understood | null
}

// Resultaten komen in beide talen, zodat wisselen van taal ook hier meteen werkt.
interface Guess {
  token: string
  canContinue: boolean
  summary: string
  summaryEn: string
  results: (RecommendationResult & { descriptionEn: string; reasonsEn: string[] })[]
}

type AnswerResponse = ({ status: 'question' } & QuestionStep) | ({ status: 'done' } & Guess)

type AnswerInput = { optionId: string } | { finish: true } | { reject: true; about: string }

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
  const [guess, setGuess] = useState<Guess | null>(null)
  const [error, setError] = useState<ErrorKind | null>(null)

  const current = steps[steps.length - 1]
  const quizAnimator = useLoopingFrameAnimator(8)
  const resultsAnimator = useLoopingFrameAnimator(8)

  // biome-ignore lint/correctness/useExhaustiveDependencies: play() is niet stabiel (nieuwe functie per render); zelfde patroon als de traditionele quiz
  useEffect(() => {
    if (phase === 'results') {
      preloadAnimationFrames('celebrating')
      resultsAnimator.play(HEADER_ANIMATIONS.celebrating)
    } else {
      const step = Math.max(0, (current?.turn ?? 1) - 1)
      const { key } = getQuizAnimationStep(step)
      quizAnimator.play(HEADER_ANIMATIONS[key])
      preloadAnimationFrames(key, getQuizAnimationStep(step + 1).key)
      // De quiz kan nu elk moment klaar zijn.
      if (current?.canFinish) preloadAnimationFrames('celebrating')
    }
  }, [phase, current?.turn])

  const onError = (err: unknown) => setError(err instanceof ApiError ? err.kind : 'error')

  const startMutation = useMutation({
    mutationFn: (about: string) => callApi<QuestionStep>('start', { about }),
    onMutate: () => setError(null),
    onSuccess: (data) => {
      setSteps([data])
      setPhase('quiz')
    },
    onError,
  })

  const answerMutation = useMutation({
    mutationFn: (input: AnswerInput) =>
      callApi<AnswerResponse>(
        'answer',
        'optionId' in input
          ? { token: current?.token, optionIds: [input.optionId] }
          : 'finish' in input
            ? { token: current?.token, finish: true }
            : { token: guess?.token, reject: true, about: input.about },
      ),
    onMutate: () => setError(null),
    onSuccess: (data) => {
      if (data.status === 'done') {
        setGuess(data)
        setPhase('results')
      } else {
        setSteps((s) => [...s, data])
        setPhase('quiz')
      }
      if (data.status === 'done' || phase === 'results') window.scrollTo({ top: 0 })
    },
    onError,
  })

  const pending = startMutation.isPending || answerMutation.isPending
  const lastInput = answerMutation.variables
  const tapped = answerMutation.isPending && lastInput && 'optionId' in lastInput ? lastInput.optionId : null

  // Bij de laatste vraag schrijft Gemini de uitleg en duurt het langer: laat dan zien dat er iets gebeurt.
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!answerMutation.isPending) return
    const timer = setTimeout(() => setSlow(true), 900)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [answerMutation.isPending])

  // Eén tik telt één keer, ook bij dubbel tikken.
  function answer(input: AnswerInput) {
    if (!pending) answerMutation.mutate(input)
  }

  function restart() {
    setSteps([])
    setGuess(null)
    setError(null)
    setPhase('intro')
  }

  function goBack() {
    if (steps.length < 2 || pending) return
    setSteps((s) => s.slice(0, -1))
    setError(null)
  }

  const errorBox = error && (
    <div role="alert" className="rounded-2xl border border-cream-line bg-white shadow-lift">
      <EmptyState
        variant="light"
        title={t(`aiQuiz.${error}Title`)}
        description={t(`aiQuiz.${error}Desc`)}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            {error === 'error' && phase !== 'intro' && lastInput && (
              <Button onClick={() => answer(lastInput)} loading={pending}>
                {t('aiQuiz.retry')}
              </Button>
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

  if (phase === 'results' && guess) {
    const english = lang === 'en'
    const results = guess.results.map((r) =>
      english ? { ...r, description: r.descriptionEn, reasons: r.reasonsEn } : r,
    )
    return (
      <PageShell>
        <PageHeader
          title={results.length ? t('aiQuiz.resultsTitle') : t('aiQuiz.title')}
          highlight={results.length ? t('aiQuiz.resultsHighlight') : undefined}
          subtitle={english ? guess.summaryEn : guess.summary}
          illustration={
            <>
              <img src={resultsAnimator.src} alt="" className="h-32 w-32 object-contain" />
              {results.length > 0 && <Studi className="h-24 w-[6.75rem]" />}
            </>
          }
        />
        <div className="container-page py-10 md:py-14">
          {/* The header hides its illustration on phones, so they celebrate here instead. */}
          {results.length > 0 && (
            <div aria-hidden="true" className="mb-6 flex items-end justify-center gap-3 md:hidden">
              <img src={resultsAnimator.src} alt="" className="h-24 w-24 object-contain" />
              <Studi className="h-16 w-[4.5rem]" />
            </div>
          )}
          {errorBox && <div className="mb-8">{errorBox}</div>}
          {results.length === 0 ? (
            <EmptyState
              variant="light"
              title={t('aiQuiz.noMatchTitle')}
              description={t('aiQuiz.noMatchDesc')}
              action={
                <Link to="/schools" className={buttonClass({ variant: 'green' })}>
                  {t('aiQuiz.allSchools')}
                </Link>
              }
            />
          ) : (
            <RecommendationList
              results={results}
              bestFooter={
                guess.canContinue && (
                  <AiReject
                    key={results[0].id}
                    onReject={(about) => answer({ reject: true, about })}
                    isPending={answerMutation.isPending}
                  />
                )
              }
            />
          )}
          <RetakeButton onRetake={restart} />
        </div>
      </PageShell>
    )
  }

  const finishing = answerMutation.isPending && !!lastInput && 'finish' in lastInput

  return (
    <PageShell>
      <QuizHeader title={t('aiQuiz.title')} subtitle={t('aiQuiz.subtitle')} frameSrc={quizAnimator.src}>
        {phase === 'quiz' && current && (
          <AiQuizProgress turn={current.turn} confidence={current.confidence} remaining={current.remaining} />
        )}
      </QuizHeader>

      <div className="relative mx-auto -mt-10 max-w-[56rem] px-5 pb-6 md:px-8 md:pb-20">
        {errorBox}

        {!error && phase === 'intro' && (
          <>
            <AiQuizIntro onStart={(about) => startMutation.mutate(about)} isPending={startMutation.isPending} />
            <p className="mt-6 text-center">
              <Link to="/quiz" className={buttonClass({ variant: 'quiet' })}>
                {t('aiQuiz.backToChooser')}
              </Link>
            </p>
          </>
        )}

        {!error && phase === 'quiz' && current && (
          <>
            {current.understood && <AiUnderstood understood={current.understood} />}
            {finishing || slow ? (
              <div className="rounded-2xl border border-cream-line bg-white shadow-lift">
                <LoadingState variant="light" message={t(finishing ? 'aiQuiz.loadingResults' : 'aiQuiz.thinking')} />
              </div>
            ) : (
              <div aria-busy={pending} className={pending ? 'opacity-60 transition-opacity duration-250' : undefined}>
                <AiQuestionCard
                  question={current.question}
                  selectedId={tapped}
                  onAnswer={(optionId) => answer({ optionId })}
                />
              </div>
            )}
            <div className="mt-5 flex min-h-12 flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={goBack} disabled={steps.length < 2 || pending}>
                <ChevronLeft size={18} aria-hidden="true" />
                {t('quiz.prev')}
              </Button>
              {current.canFinish && (
                <Button variant="quiet" onClick={() => answer({ finish: true })} disabled={pending}>
                  {t('aiQuiz.finishNow')}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </PageShell>
  )
}
