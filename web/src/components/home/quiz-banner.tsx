import { FillLink } from '@/components/common/fill-link'
import { useChaserRunnerAnimation } from '@/hooks/use-state-animation'
import { useLanguage } from '@/lib/i18n/language-context'

// The one bold gold moment of the homepage.
export function QuizBanner() {
  const { t } = useLanguage()
  const { runnerSrc } = useChaserRunnerAnimation(true)
  return (
    <section data-fi-cover="" className="bg-gold text-forest [--focus:var(--color-forest)]">
      <div className="container-page grid items-center gap-8 py-14 md:grid-cols-[1fr_auto] md:gap-16 md:py-20">
        <div>
          <h2 className="max-w-[20ch] font-display text-title font-black">{t('quizBanner.heading')}</h2>
          <p className="mt-4 max-w-[34rem] text-lg leading-relaxed">{t('quizBanner.desc')}</p>
          <FillLink
            to="/quiz"
            fillColor="#2d7a4f"
            className="mt-8 min-h-13 rounded-full bg-forest px-8 text-base font-semibold text-cream"
          >
            {t('quizBanner.cta')}
          </FillLink>
        </div>
        <img
          src={runnerSrc}
          alt=""
          className="hidden h-56 w-56 object-contain md:block lg:mr-10 lg:h-72 lg:w-72"
        />
      </div>
    </section>
  )
}
