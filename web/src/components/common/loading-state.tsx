import { useEffect, useState } from 'react'
import { type SceneName, StudiScene } from '@/components/studi/studi-scene'
import { prefersReducedMotion } from '@/lib/reduced-motion'
import { useLanguage } from '@/lib/i18n/language-context'
import { GraduateLoader } from './graduate-loader'

interface LoadingStateProps {
  message?: string
  /** 'dark' fills up Studi's face, 'light' shows a scene with him. */
  variant?: 'dark' | 'light'
  /** What Studi is doing on a light surface; by default he runs from his homework. */
  scene?: SceneName
}

export function LoadingState({ message, variant = 'dark', scene = 'homework' }: LoadingStateProps) {
  const { t } = useLanguage()
  const text = message ?? t('common.loading')
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 py-14">
      {variant === 'light' ? <StudiScene scene={scene} className="h-36 w-40" /> : <FillingGraduate />}
      <p className={`text-sm font-medium ${variant === 'light' ? 'text-ink-muted' : 'text-sage'}`}>{text}</p>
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
