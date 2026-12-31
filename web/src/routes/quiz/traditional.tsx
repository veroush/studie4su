import { createFileRoute, useRouteContext } from '@tanstack/react-router'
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
import { Celebration } from '@/components/quiz/celebration'
import { QuizHeader } from '@/components/quiz/quiz-header'
import { QuizNavRow } from '@/components/quiz/quiz-nav-row'
import { RetakeButton } from '@/components/quiz/retake-button'
import { usePageTitle } from '@/hooks/use-page-title'
import { pageHead } from '@/lib/page-head'
import { quizQuestionsQuery } from '@/lib/queries'
import { quizScene } from '@/components/studi/quiz-scenes'
import { useEffect } from 'react'

export const Route = createFileRoute('/quiz/traditional')({
  head: () => pageHead('Studiekeuzequiz'),
  loader: ({ context: { queryClient } }) => {
    if (typeof window !== 'undefined') void queryClient.prefetchQuery(quizQuestionsQuery)
  },
  component: QuizPage,
})

// Results wait here while the visitor logs in, so nobody has to do the quiz twice.
const PENDING_RESULTS_KEY = 'studie4su-quiz-results'

interface RecommendResponse {
  success: boolean
  scores: Record<string, number>
  topCluster: string
  results: RecommendationResult[]
}

function QuizPage() {
  const { lang, t } = useLanguage()
  usePageTitle(t('quiz.title'))
  const { session } = useRouteContext({ from: '__root__' })

  const {
    data: questions,
    isLoading,
    isError,
  } = useQuery(quizQuestionsQuery)

  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({})
  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState<RecommendationResult[] | null>(null)
  const [submitError, setSubmitError] = useState(false)

  useEffect(() => {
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
            illustration={!!results?.length && <Celebration />}
          />
          <div className="container-page py-10 md:py-14">
            {results && results.length > 0 ? (
              <>
                <Celebration className="mb-6 md:hidden" />
                <RecommendationList results={results} />
              </>
            ) : (
              <EmptyState variant="light" scene="shrug" title={t('quiz.noResultsTitle')} description={t('quiz.noResultsDesc')} />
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
        <EmptyState variant="light" scene="unplugged" title={t('quiz.couldNotLoad')} description={t('common.tryAgainLater')} />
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
  const scene = quizScene(step + 1)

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
      <QuizHeader title={t('quiz.title')} scene={scene} line={t(`studiScenes.lines.${scene}`)}>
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
