import { useLanguage } from '@/lib/i18n/language-context'

interface AboutHeroProps {
  heading: string
  /** The last paragraph is shown as a quote. */
  paragraphs: string[]
}

export function AboutHero({ heading, paragraphs }: AboutHeroProps) {
  const { lang } = useLanguage()
  const [lead, ...story] = paragraphs
  const quote = story.pop()

  return (
    <section className="container-page py-12 md:py-20">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h1 className="text-pretty font-display text-title font-bold text-cream">{heading}</h1>
          <p className="mt-6 text-lg leading-relaxed text-[#d5e2da]">{lead}</p>
        </div>
        <img
          src="/img/group-photo.webp"
          alt={lang === 'en' ? 'Studie4SU team group photo' : 'Studie4SU team groepsfoto'}
          width={1196}
          height={904}
          className="h-auto w-full rounded-2xl bg-cream p-5 md:p-8"
        />
      </div>
      <div className="mt-12 grid gap-10 md:mt-20 lg:grid-cols-2 lg:gap-16">
        <div className="max-w-[42rem] space-y-5 leading-relaxed text-[#d5e2da]">
          {story.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        {quote && (
          <p className="self-center border-l-4 border-gold pl-6 font-display text-section font-bold text-cream md:pl-8">
            {quote}
          </p>
        )}
      </div>
    </section>
  )
}
