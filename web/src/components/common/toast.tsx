import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '@tanstack/react-router'

interface ToastProps {
  message: string
  visible: boolean
  onDismiss: () => void
  durationMs?: number
  linkTo?: string
  linkLabel?: string
}

export function Toast({ message, visible, onDismiss, durationMs = 3500, linkTo, linkLabel }: ToastProps) {
  // Callers pass a new function every render; a ref keeps that from restarting the timer.
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new message restarts the timer
  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => dismiss.current(), durationMs)
    return () => clearTimeout(timer)
  }, [visible, message, durationMs])

  if (typeof document === 'undefined' || !message) return null

  // Rendered in <body>, because "fixed" sticks to any parent that has a transform.
  // On phones it sits above Studi's button instead of on top of it.
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      data-studi-ignore=""
      className={`fixed bottom-24 left-1/2 z-[10000] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-gold/40 bg-forest px-5 py-3 text-sm font-medium text-cream shadow-overlay transition-[opacity,translate] duration-250 [--focus:var(--color-gold)] md:bottom-8 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <span>{message}</span>
      {linkTo && visible && (
        <Link to={linkTo} onClick={onDismiss} className="font-semibold text-gold underline-offset-4 hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>,
    document.body,
  )
}

interface ToastMessage {
  message: string
  linkTo?: string
  linkLabel?: string
}

let notify: ((toast: ToastMessage) => void) | null = null

/** Shows a message in the site-wide toast. It survives even if the caller disappears. */
export function showToast(toast: ToastMessage) {
  notify?.(toast)
}

/** Mounted once in __root.tsx. */
export function ToastHost() {
  const [toast, setToast] = useState<ToastMessage & { visible: boolean }>({ message: '', visible: false })

  useEffect(() => {
    notify = (next) => setToast({ ...next, visible: true })
    return () => {
      notify = null
    }
  }, [])

  return <Toast {...toast} onDismiss={() => setToast((current) => ({ ...current, visible: false }))} />
}
