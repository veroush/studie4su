import { useEffect, useState } from 'react'
import { useChaserRunnerAnimation } from '@/hooks/use-state-animation'
import { prefersReducedMotion } from '@/lib/reduced-motion'
import { useLanguage } from '@/lib/i18n/language-context'
import { GraduateLoader } from './graduate-loader'

interface LoadingStateProps {
  message?: string
  /** 'dark' shows the graduate, 'light' the chasing stickmen (black line art needs a light surface). */
  variant?: 'dark' | 'light'
}

export function LoadingState({ message, variant = 'dark' }: LoadingStateProps) {
  const { t } = useLanguage()
  const text = message ?? t('common.loading')
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 py-14">
      {variant === 'light' ? <ChasingStickmen /> : <FillingGraduate />}
      <p className={`text-sm font-medium ${variant === 'light' ? 'text-ink-muted' : 'text-sage'}`}>{text}</p>
    </div>
  )
}

function ChasingStickmen() {
  const { chaserSrc, runnerSrc } = useChaserRunnerAnimation(true)
  return (
    <div aria-hidden="true" className="flex items-end gap-12 border-b-2 border-ink/15 px-6">
      <img src={chaserSrc} alt="" className="h-24 w-24 object-contain" />
      <img src={runnerSrc} alt="" className="h-24 w-24 object-contain" />
    </div>
  )
}

function FillingGraduate() {
  // No real progress value is available here (we're just waiting on a
  // fetch), so animate the fill back and forth to read as "in progress"
  // rather than a stalled 0% or 100%.
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setProgress(60)
      return
    }
    let frame: number
    const start = performance.now()
    const cycleMs = 1600

    const tick = (now: number) => {
      const t = ((now - start) % cycleMs) / cycleMs
      const pct = t < 0.5 ? t * 2 : 2 - t * 2
      setProgress(pct * 100)
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <GraduateLoader progress={progress} size={120} showLabel={false} />
}
