import { createFileRoute, Link, useNavigate, useRouteContext } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n/language-context'
import { Button, buttonClass } from '@/components/common/button'
import { LoadingState } from '@/components/common/loading-state'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { PageShell } from '@/components/layout/page-shell'
import { Celebration } from '@/components/quiz/celebration'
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
import { saveAbout } from '@/components/quiz/ai/saved-about'
import { quizScene } from '@/components/studi/quiz-scenes'

// Iedereen ziet de uitleg; pas bij Start is een account nodig. De server (/api/ai/quiz/*) controleert dat zelf.
export const Route = createFileRoute('/quiz/')({
  head: () => pageHead('Studi Quiz', 'Doe de gratis Studi Quiz en ontdek welke opleiding in Suriname bij je past.'),
  component: StudiQuizPage,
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
  constructor(public kind: ErrorKind | 'login') {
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
  if (res.status === 401) throw new ApiError('login')
  if (res.status === 409) throw new ApiError('expired')
  if (!res.ok) throw new ApiError('error')
  return res.json()
}

function StudiQuizPage() {
  const { lang, t } = useLanguage()
  const { session } = useRouteContext({ from: '__root__' })
  const navigate = useNavigate()
  usePageTitle(t('aiQuiz.title'))
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'results'>('intro')
  // Elke stap is een onveranderlijk token van de server; "Vorige" haalt simpelweg de vorige stap terug.
  const [steps, setSteps] = useState<QuestionStep[]>([])
  const [guess, setGuess] = useState<Guess | null>(null)
  const [error, setError] = useState<ErrorKind | null>(null)

  const current = steps[steps.length - 1]
  const scene = quizScene(current?.turn ?? 1)

  const onError = (err: unknown) => {
    const kind = err instanceof ApiError ? err.kind : 'error'
    setError(kind === 'login' ? 'expired' : kind)
  }

  function logInFirst(about: string) {
    saveAbout(about)
    navigate({ to: '/login', search: { redirect: '/quiz' } })
  }

  const startMutation = useMutation({
    mutationFn: (about: string) => callApi<QuestionStep>('start', { about }),
    onMutate: () => setError(null),
    onSuccess: (data) => {
      saveAbout('')
      setSteps([data])
      setPhase('quiz')
    },
    // Ondertussen uitgelogd: eerst inloggen, daarna verder waar je was.
    onError: (err, about) => {
      if (err instanceof ApiError && err.kind === 'login') logInFirst(about)
      else onError(err)
    },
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
        scene={error === 'error' ? 'unplugged' : 'confused'}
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
              <Link to="/schools" className={buttonClass({ variant: 'green' })}>
                {t('aiQuiz.allSchools')}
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
          illustration={results.length > 0 && <Celebration />}
        />
        <div className="container-page py-10 md:py-14">
          {results.length > 0 && <Celebration className="mb-6 md:hidden" />}
          {errorBox && <div className="mb-8">{errorBox}</div>}
          {results.length === 0 ? (
            <EmptyState
              variant="light"
              scene="shrug"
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
      <QuizHeader
        title={t('aiQuiz.title')}
        subtitle={t('aiQuiz.subtitle')}
        scene={phase === 'quiz' ? scene : 'hello'}
        line={phase === 'quiz' ? t(`studiScenes.lines.${scene}`) : undefined}
      >
        {phase === 'quiz' && current && (
          <AiQuizProgress turn={current.turn} confidence={current.confidence} remaining={current.remaining} />
        )}
      </QuizHeader>

      <div className="relative mx-auto -mt-10 max-w-[56rem] px-5 pb-6 md:px-8 md:pb-20">
        {errorBox}

        {!error && phase === 'intro' && (
          <AiQuizIntro
            onStart={(about) => (session?.user ? startMutation.mutate(about) : logInFirst(about))}
            isPending={startMutation.isPending}
            needsLogin={!session?.user}
          />
        )}

        {!error && phase === 'quiz' && current && (
          <>
            {current.understood && <AiUnderstood understood={current.understood} />}
            {finishing || slow ? (
              <div className="rounded-2xl border border-cream-line bg-white shadow-lift">
                <LoadingState
                  variant="light"
                  scene={finishing ? 'sort' : 'idea'}
                  message={t(finishing ? 'aiQuiz.loadingResults' : 'aiQuiz.thinking')}
                />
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
