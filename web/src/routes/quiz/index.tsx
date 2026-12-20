import { createFileRoute, Link, useRouteContext } from '@tanstack/react-router'
import { ClipboardList, Lock, Sparkles } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/language-context'
import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'

export const Route = createFileRoute('/quiz/')({ component: QuizChooserPage })

// Keuzepagina: de traditionele quiz (ongewijzigd, nu op /quiz/traditional) of de AI-quiz (/quiz/ai).
function QuizChooserPage() {
  const { t } = useLanguage()
  const { session } = useRouteContext({ from: '__root__' })
  const loggedIn = !!session?.user

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="bg-gradient-to-br from-[#F3F4F6] via-[#eefbf3] to-[#fbecb8] flex-1 flex flex-col">
        <main className="mx-auto w-full max-w-[68rem] px-4 sm:px-6 pt-12 pb-20 flex-1">
          <header className="text-center mb-10">
            <h1 className="text-3xl md:text-4xl font-bold text-[#111827] mb-2">{t('quizChooser.title')}</h1>
            <p className="text-[#4b5563]">{t('quizChooser.subtitle')}</p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ChooserCard
              to="/quiz/traditional"
              icon={<ClipboardList size={28} />}
              title={t('quizChooser.traditionalTitle')}
              description={t('quizChooser.traditionalDesc')}
              cta={t('quizChooser.traditionalCta')}
            />
            <ChooserCard
              to="/quiz/ai"
              icon={<Sparkles size={28} />}
              title={t('quizChooser.aiTitle')}
              description={t('quizChooser.aiDesc')}
              cta={t('quizChooser.aiCta')}
              badge={t('quizChooser.aiBadge')}
              note={loggedIn ? undefined : t('quizChooser.loginRequired')}
            />
          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}

interface ChooserCardProps {
  to: '/quiz/traditional' | '/quiz/ai'
  icon: React.ReactNode
  title: string
  description: string
  cta: string
  badge?: string
  note?: string
}

function ChooserCard({ to, icon, title, description, cta, badge, note }: ChooserCardProps) {
  return (
    <Link
      to={to}
      className="group bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow p-7 flex flex-col gap-4 border-2 border-transparent hover:border-[#86efac] focus-visible:border-[#16a34a] outline-none"
    >
      <div className="flex items-center justify-between">
        <span className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#16a34a] to-[#15803d] text-white flex items-center justify-center">
          {icon}
        </span>
        {badge && (
          <span className="bg-[#fef08a] text-[#854d0e] text-xs font-semibold rounded-full px-3 py-1">{badge}</span>
        )}
      </div>
      <h2 className="text-2xl font-semibold text-[#111827]">{title}</h2>
      <p className="text-[#4b5563] leading-relaxed flex-1">{description}</p>
      {note && (
        <p className="flex items-center gap-1.5 text-sm text-[#6b7280]">
          <Lock size={14} /> {note}
        </p>
      )}
      <span className="self-start rounded-lg bg-[#16a34a] group-hover:bg-[#15803d] text-white text-sm font-semibold px-6 py-2.5 transition-colors">
        {cta}
      </span>
    </Link>
  )
}
