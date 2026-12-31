import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { FillLink } from '@/components/common/fill-link'
import { SCENES, type SceneName, StudiScene } from '@/components/studi/studi-scene'
import { useLanguage } from '@/lib/i18n/language-context'
import { detailStaleTime } from '@/lib/queries'
import { prefersReducedMotion } from '@/lib/reduced-motion'
import { HERO_CAREERS } from './hero-careers'

const WORD_MS = 3200

interface HeroProgram {
  name: string
  school: { name: string; shortName: string | null } | null
}

/** Same key as the program page, so that page opens straight away. */
function useProgram(id: string) {
  const { data } = useQuery({
    queryKey: ['program', id],
    staleTime: detailStaleTime,
    retry: false,
    queryFn: async (): Promise<HeroProgram> => {
      const res = await fetch(`/api/programs/${id}`)
      if (!res.ok) throw new Error('Failed to fetch program')
      return res.json()
    },
  })
  return data
}

interface HeroProps {
  /** Left out while they are still loading. */
  schoolCount?: number
  programCount?: number
}

/** "Later word ik …": the career keeps changing, and Studi acts each one out. */
export function Hero({ schoolCount, programCount }: HeroProps) {
  const { lang, t } = useLanguage()
  const sectionRef = useRef<HTMLElement>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false) // the mouse or the keyboard is on the study

  const career = HERO_CAREERS[index]
  const nextIndex = (index + 1) % HERO_CAREERS.length
  const program = useProgram(career.programId)
  useProgram(HERO_CAREERS[nextIndex].programId) // ready before its word appears

  useEffect(() => {
    if (prefersReducedMotion()) setPaused(true)
  }, [])

  useEffect(() => {
    if (paused || held) return
    const id = window.setInterval(() => {
      // Nobody is watching: behind the opening screen, in another tab or scrolled past.
      if (document.hidden || document.getElementById('splash')) return
      if ((sectionRef.current?.getBoundingClientRect().bottom ?? 0) < 0) return
      setIndex(nextIndex)
    }, WORD_MS)
    return () => window.clearInterval(id)
  }, [paused, held, nextIndex])

  const word = `${career[lang]}.`
  // "an entrepreneur." doesn't fit on a phone or next to Studi at full size.
  const wordClass = `hero-word inline-block text-gold ${word.length > 15 ? 'text-[.88em]' : ''}`

  return (
    <section
      ref={sectionRef}
      data-fi-cover=""
      className="hero relative flex flex-col overflow-hidden bg-forest"
    >
      <div className="container-page relative flex flex-col justify-end pt-8 md:flex-1 md:pt-10">
        <h1 className="hero-type font-display font-black text-cream">
          <span aria-hidden="true">{t('home.heroLead')}</span>
          <span className="sr-only">{t('home.heroTitle')}</span>
        </h1>
        {/* The link with the study below says the same, so this one is only for the mouse. */}
        <div
          aria-hidden="true"
          className="hero-type hero-ground w-fit font-display font-black"
          onMouseEnter={() => setHeld(true)}
          onMouseLeave={() => setHeld(false)}
        >
          {program ? (
            <Link
              key={word}
              to="/programs/$programId"
              params={{ programId: career.programId }}
              tabIndex={-1}
              className={wordClass}
            >
              {word}
            </Link>
          ) : (
            <span key={word} className={wordClass}>
              {word}
            </span>
          )}
        </div>
        <HeroStudi scene={career.scene} />
      </div>

      <div aria-hidden="true" className="relative h-0.5 flex-shrink-0 bg-cream" />

      <div className="container-page pb-10 pt-3 md:pb-12 md:pt-4">
        <div className="flex min-h-16 items-start gap-1 md:min-h-11">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={t(paused ? 'home.heroPlay' : 'home.heroPause')}
            className="-ml-3.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-sage transition-colors duration-200 hover:text-cream"
          >
            {paused ? <Play size={18} fill="currentColor" aria-hidden="true" /> : <Pause size={18} fill="currentColor" aria-hidden="true" />}
          </button>
          {program && (
            <Link
              to="/programs/$programId"
              params={{ programId: career.programId }}
              className="group py-2.5 leading-snug text-cream md:text-lg"
              onMouseEnter={() => setHeld(true)}
              onMouseLeave={() => setHeld(false)}
              onFocus={() => setHeld(true)}
              onBlur={() => setHeld(false)}
            >
              <span className="sr-only">{word} </span>
              <span className="underline decoration-gold/60 underline-offset-4 group-hover:decoration-gold">
                {t('home.heroStudy', {
                  program: program.name,
                  school: program.school?.shortName ?? program.school?.name ?? '',
                })}
              </span>
              <ArrowRight
                size={18}
                aria-hidden="true"
                className="ml-2 inline text-gold transition-transform duration-250 group-hover:translate-x-1"
              />
            </Link>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-6 md:mt-8 md:flex-row md:items-center md:gap-12">
          <div className="flex flex-shrink-0 flex-wrap items-center gap-x-7 gap-y-2">
            <FillLink
              to="/quiz"
              fillColor="#f7d98a"
              className="min-h-13 rounded-lg bg-gold px-7 text-base font-semibold text-forest"
            >
              {t('home.ctaQuiz')}
            </FillLink>
            <Link
              to="/schools"
              className="inline-flex min-h-11 items-center font-semibold text-cream underline decoration-cream/40 underline-offset-4 transition-colors duration-200 hover:decoration-cream"
            >
              {t('home.ctaSchools')}
            </Link>
          </div>
          <p className="max-w-[31rem] leading-relaxed text-[#b9cdc0]">
            {schoolCount && programCount
              ? t('home.heroCount', { programs: programCount, schools: schoolCount })
              : t('home.heroCountLoading')}{' '}
            {t('home.heroIntro')}
          </p>
        </div>
      </div>
    </section>
  )
}

// In the scenes his soles are at y = 92; (0, 0) is his neck.
const SOLES = 92

/** Every scene has its own box. This keeps him equally large, on the same spot of the line. */
function HeroStudi({ scene }: { scene: SceneName }) {
  const [x, y, width, height] = SCENES[scene].box.split(' ').map(Number)
  const style = {
    '--x': x,
    '--w': width,
    '--h': height,
    '--below': y + height - SOLES,
  } as CSSProperties
  return (
    <div className="hero-studi">
      <div style={style}>
        <StudiScene scene={scene} className="h-full w-full" />
      </div>
    </div>
  )
}
