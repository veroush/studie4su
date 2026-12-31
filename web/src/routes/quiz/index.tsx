import { createFileRoute, Link, useRouteContext } from '@tanstack/react-router'
import { ClipboardList, Lock } from 'lucide-react'
import { buttonClass } from '@/components/common/button'
import { PageHeader } from '@/components/common/page-header'
import { Studi } from '@/components/common/studi'
import { PageShell } from '@/components/layout/page-shell'
import { StudiScene } from '@/components/studi/studi-scene'
import { usePageTitle } from '@/hooks/use-page-title'
import { useLanguage } from '@/lib/i18n/language-context'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/quiz/')({
  head: () => pageHead('Studiekeuzequiz', 'Doe de gratis studiekeuzequiz en ontdek welke opleiding in Suriname bij je past.'),
  component: QuizChooserPage,
})

// Keuzepagina: de traditionele quiz (ongewijzigd, nu op /quiz/traditional) of de AI-quiz (/quiz/ai).
function QuizChooserPage() {
  const { t } = useLanguage()
  usePageTitle(t('quiz.title'))
  const { session } = useRouteContext({ from: '__root__' })
  const loggedIn = !!session?.user

  return (
    <PageShell>
      <PageHeader
        title={t('quizChooser.title')}
        highlight={t('quizChooser.titleHighlight')}
        subtitle={t('quizChooser.subtitle')}
        illustration={<StudiScene scene="confused" className="h-40 w-32" />}
        overlap
      />
      <div className="container-page relative -mt-12 grid gap-6 pb-20 md:grid-cols-2 md:pb-28 lg:gap-8">
        <ChooserCard
          to="/quiz/traditional"
          icon={<ClipboardList size={26} aria-hidden="true" />}
          title={t('quizChooser.traditionalTitle')}
          description={t('quizChooser.traditionalDesc')}
          cta={t('quizChooser.traditionalCta')}
        />
        <ChooserCard
          to="/quiz/ai"
          icon={<Studi className="h-12 w-[3.25rem]" />}
          title={t('quizChooser.aiTitle')}
          description={t('quizChooser.aiDesc')}
          cta={t('quizChooser.aiCta')}
          badge={t('quizChooser.aiBadge')}
          note={loggedIn ? undefined : t('quizChooser.loginRequired')}
        />
      </div>
    </PageShell>
  )
}

interface ChooserCardProps {
  to: '/quiz/traditional' | '/quiz/ai'
  icon: React.ReactNode
  title: string
  description: string
  cta: string
  /** Also gives the card its gold accent. */
  badge?: string
  note?: string
}

function ChooserCard({ to, icon, title, description, cta, badge, note }: ChooserCardProps) {
  return (
    <Link
      to={to}
      className={`group flex flex-col rounded-2xl border bg-white p-7 shadow-lift transition-[border-color,translate] duration-250 hover:-translate-y-1 md:p-9 ${
        badge ? 'border-gold ring-1 ring-gold' : 'border-cream-line hover:border-green/40'
      }`}
    >
      <span className="flex items-center justify-between">
        <span
          className={`flex h-14 w-14 items-center justify-center rounded-xl ${
            badge ? 'bg-gold-tint' : 'bg-green-tint text-green-deep'
          }`}
        >
          {icon}
        </span>
        {badge && <span className="rounded-full bg-gold-tint px-3 py-1 text-sm font-semibold text-gold-ink">{badge}</span>}
      </span>
      <h2 className="mt-6 font-display text-[1.75rem] font-bold leading-tight">{title}</h2>
      <p className="mt-3 flex-1 text-lg leading-relaxed text-ink-muted">{description}</p>
      <span className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <span className={buttonClass({ variant: 'green', size: 'lg', className: 'group-hover:bg-green-deep' })}>{cta}</span>
        {note && (
          <span className="flex items-center gap-2 text-sm text-ink-muted">
            <Lock size={15} aria-hidden="true" /> {note}
          </span>
        )}
      </span>
    </Link>
  )
}
