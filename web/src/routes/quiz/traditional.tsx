import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useLanguage } from '@/lib/i18n/language-context'
import { Button } from '@/components/common/button'
import { LoadingState } from '@/components/common/loading-state'
import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { PageShell } from '@/components/layout/page-shell'
import { AuthGate } from '@/components/quiz/auth-gate'
import { type RecommendationResult, RecommendationList } from '@/components/quiz/recommendation-card'
import { ProgressBar } from '@/components/quiz/progress-bar'
import { QuestionCard } from '@/components/quiz/question-card'
import { QuizHeader } from '@/components/quiz/quiz-header'
import { QuizNavRow } from '@/components/quiz/quiz-nav-row'
import { RetakeButton } from '@/components/quiz/retake-button'
import { usePageTitle } from '@/hooks/use-page-title'
import { authClient } from '@/lib/auth-client'
import { pageHead } from '@/lib/page-head'
import {
  HEADER_ANIMATIONS,
  getQuizAnimationStep,
  preloadAnimationFrames,
  useLoopingFrameAnimator,
} from '@/hooks/use-header-stickman'
import { useEffect } from 'react'

export const Route = createFileRoute('/quiz/traditional')({
  head: () => pageHead('Studiekeuzequiz'),
  component: QuizPage,
})

// Results wait here while the visitor logs in, so nobody has to do the quiz twice.
const PENDING_RESULTS_KEY = 'studie4su-quiz-results'

interface QuizOption {
  id: string
  text: string
  textEn: string | null
}

interface QuizQuestionApi {
  id: string
  text: string
  textEn: string | null
  type: string
  orderIndex: number
  questionKey: string
  options: QuizOption[]
}

interface RecommendResponse {
  success: boolean
  scores: Record<string, number>
  topCluster: string
  results: RecommendationResult[]
}

function QuizPage() {
  const { lang, t } = useLanguage()
  usePageTitle(t('quiz.title'))
  const { data: session } = authClient.useSession()

  const {
    data: questions,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['quiz-questions'],
    queryFn: async (): Promise<QuizQuestionApi[]> => {
      const res = await fetch('/api/quiz/questions')
      if (!res.ok) throw new Error('Failed to fetch quiz questions')
      return res.json()
    },
  })

  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({})
  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState<RecommendationResult[] | null>(null)
  const [submitError, setSubmitError] = useState(false)

  const quizAnimator = useLoopingFrameAnimator(8)
  const resultsAnimator = useLoopingFrameAnimator(8)

  useEffect(() => {
    preloadAnimationFrames()
    try {
      const saved = JSON.parse(sessionStorage.getItem(PENDING_RESULTS_KEY) ?? 'null')
      if (Array.isArray(saved)) {
        setResults(saved)
        setShowResults(true)
      }
    } catch {
      sessionStorage.removeItem(PENDING_RESULTS_KEY)
    }
  }, [])

  useEffect(() => {
    if (showResults && session?.user) sessionStorage.removeItem(PENDING_RESULTS_KEY)
  }, [showResults, session])

  useEffect(() => {
    if (showResults) return
    const animStep = getQuizAnimationStep(step)
    quizAnimator.play(HEADER_ANIMATIONS[animStep.key])
  }, [step, showResults])

  useEffect(() => {
    if (showResults) resultsAnimator.play(HEADER_ANIMATIONS.celebrating)
  }, [showResults])

  const recommendMutation = useMutation({
    mutationFn: async (): Promise<RecommendResponse> => {
      const res = await fetch('/api/quiz/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, lang }),
      })
      if (!res.ok) throw new Error('Failed to get recommendations')
      return res.json()
    },
    onSuccess: (data) => {
      setResults(data.results)
      setShowResults(true)
      window.scrollTo({ top: 0 })
      sessionStorage.setItem(PENDING_RESULTS_KEY, JSON.stringify(data.results))
      // fire-and-forget, matches v1 behavior — result already shown either way
      fetch('/api/quiz/submit-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          topProgramId: data.results[0]?.id ?? '',
          scores: data.scores,
        }),
      }).catch(() => {})
    },
    onError: () => setSubmitError(true),
  })

  if (isLoading && !showResults) {
    return (
      <PageShell>
        <LoadingState variant="light" message={t('quiz.loadingQuestions')} />
      </PageShell>
    )
  }

  if (showResults) {
    return (
      <PageShell>
        <AuthGate resumeTo="/quiz/traditional">
          <PageHeader
            title={t('quiz.resultsTitle')}
            highlight={t('quiz.resultsHighlight')}
            subtitle={t('quiz.resultsSubtitle')}
            illustration={<img src={resultsAnimator.src} alt="" className="h-32 w-32 object-contain" />}
          />
          <div className="container-page py-10 md:py-14">
            {results && results.length > 0 ? (
              <RecommendationList results={results} />
            ) : (
              <EmptyState variant="light" title={t('quiz.noResultsTitle')} description={t('quiz.noResultsDesc')} />
            )}
            <RetakeButton onRetake={retake} />
          </div>
        </AuthGate>
      </PageShell>
    )
  }

  if (isError || !questions || questions.length === 0) {
    return (
      <PageShell>
        <EmptyState variant="light" title={t('quiz.couldNotLoad')} description={t('common.tryAgainLater')} />
      </PageShell>
    )
  }

  const q = questions[step]
  const currentAnswer = answers[q.questionKey]
  const isMultiple = q.type === 'multiple'

  const isAnswered = isMultiple
    ? Array.isArray(currentAnswer) && currentAnswer.length > 0
    : typeof currentAnswer === 'string' && currentAnswer !== ''

  const total = questions.length

  function toggleOption(optionText: string) {
    setAnswers((prev) => {
      if (isMultiple) {
        const current = (prev[q.questionKey] as string[] | undefined) ?? []
        const next = current.includes(optionText)
          ? current.filter((o) => o !== optionText)
          : [...current, optionText]
        return { ...prev, [q.questionKey]: next }
      }
      return { ...prev, [q.questionKey]: optionText }
    })
  }

  function handleNext() {
    if (!isAnswered) return
    if (step < total - 1) {
      setStep((s) => s + 1)
    } else {
      setSubmitError(false)
      recommendMutation.mutate()
    }
  }

  function handlePrev() {
    if (step > 0) setStep((s) => s - 1)
  }

  function retake() {
    setStep(0)
    setAnswers({})
    setShowResults(false)
    setResults(null)
    setSubmitError(false)
    sessionStorage.removeItem(PENDING_RESULTS_KEY)
    window.scrollTo({ top: 0 })
  }

  return (
    <PageShell>
      <QuizHeader title={t('quiz.title')} subtitle={t('quiz.subtitle')} frameSrc={quizAnimator.src}>
        <ProgressBar
          label={t('quiz.progress', { current: step + 1, total })}
          detail={`${Math.round(((step + 1) / total) * 100)}%`}
          value={Math.round(((step + 1) / total) * 100)}
        />
      </QuizHeader>

      <div className="relative mx-auto -mt-10 max-w-[56rem] px-5 md:px-8 md:pb-20">
        <QuestionCard
          question={lang === 'en' && q.textEn ? q.textEn : q.text}
          options={q.options}
          lang={lang}
          multiple={isMultiple}
          selectedAnswer={currentAnswer}
          onToggle={toggleOption}
        />

        {submitError && (
          <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger-tint px-5 py-4 text-danger">
            <span className="font-medium">
              {t('quiz.couldNotLoadResults')}. {t('common.tryAgainLater')}
            </span>
            <Button variant="outline" size="sm" onClick={handleNext}>
              {t('common.retry')}
            </Button>
          </div>
        )}

        <QuizNavRow
          onPrev={handlePrev}
          onNext={handleNext}
          canGoPrev={step > 0}
          canGoNext={isAnswered && !recommendMutation.isPending}
          isLast={step === total - 1}
          isPending={recommendMutation.isPending}
        />
      </div>
    </PageShell>
  )
}
