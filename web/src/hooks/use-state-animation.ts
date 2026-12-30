import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '@/lib/reduced-motion'

const CHASER_FRAMES = [
  '/img/chasing-1.webp', '/img/chasing-2.webp', '/img/chasing-3.webp',
  '/img/chasing-4.webp', '/img/chasing-5.webp', '/img/chasing-6.webp',
]
const RUNNER_FRAMES = [
  '/img/running-1.webp', '/img/running-2.webp', '/img/running-3.webp',
  '/img/running-4.webp', '/img/running-5.webp', '/img/running-6.webp',
]
const STICKMAN_CONFUSED_FRAMES = [
  '/img/stickman-confused1.webp', '/img/stickman-confused2.webp',
  '/img/stickman-confused3.webp', '/img/stickman-confused4.webp',
]

// Ported from v1 public/js/state-loader.js — that file starts both
// animations at frame index 1 (not 0), so we replicate that exactly.
export function useChaserRunnerAnimation(active: boolean) {
  const [frame, setFrame] = useState(1)

  useEffect(() => {
    if (!active || prefersReducedMotion()) return
    setFrame(1)
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % CHASER_FRAMES.length)
    }, 150)
    return () => window.clearInterval(id)
  }, [active])

  return { chaserSrc: CHASER_FRAMES[frame], runnerSrc: RUNNER_FRAMES[frame] }
}

export function useConfusedStickmanAnimation(active: boolean) {
  const [frame, setFrame] = useState(1)

  useEffect(() => {
    if (!active || prefersReducedMotion()) return
    setFrame(1)
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % STICKMAN_CONFUSED_FRAMES.length)
    }, 400)
    return () => window.clearInterval(id)
  }, [active])

  return STICKMAN_CONFUSED_FRAMES[frame]
}