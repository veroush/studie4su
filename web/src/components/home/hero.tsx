import { FillLink } from '@/components/common/fill-link'
import { useLanguage } from '@/lib/i18n/language-context'

interface HeroStat {
  value: string
  label: string
}

interface HeroProps {
  stats: HeroStat[]
}

export function Hero({ stats }: HeroProps) {
  const { t } = useLanguage()
  return (
    <section className="relative flex min-h-[calc(100svh-69px)] items-center overflow-hidden py-14">
      {/* One soft light behind the headline */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_70%_75%_at_50%_40%,rgb(45_122_79/0.32),rgb(45_122_79/0.14)_45%,rgb(45_122_79/0.04)_72%,rgb(45_122_79/0)_100%)]"
      />

      <div className="container-page relative z-10 text-center">
        <span className="inline-flex items-center rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold">
          {t('home.badge')}
        </span>

        <h1 className="mb-6 mt-7 font-display text-hero font-black text-cream">
          {t('home.titleLine1')} <span className="text-gold">{t('home.titleHighlight')}</span>
          <span className="block">{t('home.titleLine2')}</span>
        </h1>

        <p className="mx-auto mb-9 max-w-[36rem] text-base leading-relaxed text-[#b9cdc0] md:text-lg">
          {t('home.intro')}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <FillLink
            to="/quiz"
            fillColor="#f7d98a"
            className="min-h-13 rounded-full bg-gold px-8 text-base font-semibold text-forest shadow-overlay"
          >
            {t('home.ctaQuiz')}
          </FillLink>
          <FillLink
            to="/schools"
            fillColor="#faf6ee"
            activeTextClassName="text-forest!"
            className="min-h-13 rounded-full border border-white/30 px-8 text-base font-semibold text-cream"
          >
            {t('home.ctaSchools')}
          </FillLink>
        </div>

        <dl className="mx-auto mt-14 flex max-w-xl justify-center divide-x divide-white/15 md:mt-16">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-1 flex-col-reverse px-3">
              <dt className="mt-1 text-sm text-sage">{stat.label}</dt>
              <dd className="font-display text-3xl font-black lining-nums text-gold md:text-4xl">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
