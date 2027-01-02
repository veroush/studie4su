import { Link } from '@tanstack/react-router'
import { Check, School } from 'lucide-react'
import { buttonClass } from '@/components/common/button'
import { useLanguage } from '@/lib/i18n/language-context'

export interface RecommendationResult {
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

/** The best match large on dark green, the others as compact cards below it. */
export function RecommendationList({
  results,
  bestFooter,
}: {
  results: RecommendationResult[]
  /** Extra actions at the bottom of the best match (AI quiz: "not for me"). */
  bestFooter?: React.ReactNode
}) {
  const { t } = useLanguage()
  const [best, ...others] = results
  return (
    <>
      <BestMatch result={best} footer={bestFooter} />
      {others.length > 0 && (
        <>
          <h2 className="mb-6 mt-14 font-display text-section font-bold">{t('quiz.otherMatches')}</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            {others.map((result, i) => (
              <OtherMatch key={result.id} rank={i + 2} result={result} />
            ))}
          </div>
        </>
      )}
    </>
  )
}

function BestMatch({ result, footer }: { result: RecommendationResult; footer?: React.ReactNode }) {
  const { t } = useLanguage()
  return (
    <article className="surface-dark overflow-hidden rounded-2xl border-t-8 border-gold shadow-lift">
      <div className="grid gap-8 p-7 md:grid-cols-[1fr_auto] md:gap-12 md:p-11">
        <div className="min-w-0">
          <p className="inline-flex rounded-full bg-gold px-3.5 py-1 text-sm font-semibold text-forest">
            {t('quiz.bestMatch')}
          </p>
          <h2 className="mt-4 font-display text-title font-bold text-cream">{result.title}</h2>
          <p className="mt-2 flex items-center gap-2 text-lg text-[#b9cdc0]">
            <School size={20} className="flex-shrink-0 text-gold" aria-hidden="true" />
            {result.school}
          </p>
        </div>
        <p className="font-display text-6xl font-black lining-nums leading-none text-gold md:text-7xl">
          {result.match}%<span className="mt-1 block font-sans text-base font-medium text-sage">match</span>
        </p>
        <div className="md:col-span-2">
          <p className="max-w-[44rem] text-lg leading-relaxed text-cream">{result.description}</p>
          {result.reasons.length > 0 && (
            <>
              <h3 className="mt-7 font-display text-card font-bold text-cream">{t('quiz.whyRecommended')}</h3>
              <ul className="mt-3 flex flex-col gap-2">
                {result.reasons.map((reason) => (
                  <li key={reason} className="flex items-start gap-3 text-[#d5e2da]">
                    <Check size={20} className="mt-0.5 flex-shrink-0 text-gold" aria-hidden="true" />
                    {reason}
                  </li>
                ))}
              </ul>
            </>
          )}
          {result.requiredLevel && (
            <p className="mt-6 text-[#d5e2da]">
              <strong className="text-cream">{t('quiz.requiredLevel')}</strong> {result.requiredLevel}
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/programs/$programId"
              params={{ programId: result.id }}
              className={buttonClass({ variant: 'gold', size: 'lg' })}
            >
              {t('quiz.viewProgram')}
            </Link>
            <Link
              to="/schools/$schoolId"
              params={{ schoolId: result.schoolId }}
              className={buttonClass({ variant: 'outline-dark', size: 'lg' })}
            >
              {t('quiz.viewSchool')}
            </Link>
          </div>
          {footer}
        </div>
      </div>
    </article>
  )
}

function OtherMatch({ rank, result }: { rank: number; result: RecommendationResult }) {
  const { t } = useLanguage()
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-cream-line bg-white p-6 md:p-7">
      <div className="grid grid-cols-[auto_1fr] items-start gap-x-4 sm:grid-cols-[auto_1fr_auto]">
        <span
          role="img"
          aria-label={t('quiz.rank', { rank })}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-green-tint font-display text-lg font-bold lining-nums text-green-deep"
        >
          {rank}
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-card font-bold">{result.title}</h3>
          <p className="mt-1 text-sm text-ink-muted">{result.school}</p>
        </div>
        <span className="whitespace-nowrap font-semibold text-green-deep max-sm:col-start-2 max-sm:mt-1">
          {result.match}
          {t('quiz.matchSuffix')}
        </span>
      </div>
      <p className="mt-4 line-clamp-3 text-wrap text-sm leading-relaxed text-ink-muted">{result.description}</p>
      <ul className="mt-4 flex flex-col gap-1.5 text-sm">
        {result.reasons.map((reason) => (
          <li key={reason} className="flex items-start gap-2">
            <Check size={16} className="mt-0.5 flex-shrink-0 text-green" aria-hidden="true" />
            {reason}
          </li>
        ))}
      </ul>
      {result.requiredLevel && (
        <p className="mt-4 text-sm text-ink-muted">
          <strong className="text-ink">{t('quiz.requiredLevel')}</strong> {result.requiredLevel}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
        <Link
          to="/programs/$programId"
          params={{ programId: result.id }}
          className={buttonClass({ variant: 'outline' })}
        >
          {t('quiz.viewProgram')}
        </Link>
        <Link
          to="/schools/$schoolId"
          params={{ schoolId: result.schoolId }}
          className={buttonClass({ variant: 'quiet', className: 'px-3' })}
        >
          {t('quiz.viewSchool')}
        </Link>
      </div>
    </article>
  )
}
