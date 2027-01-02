import { useEffect, useId, useRef } from 'react'
import { useLanguage } from '@/lib/i18n/language-context'
import { Button } from './button'

interface ConfirmModalProps {
  open: boolean
  title: string
  description?: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  /** Escape key. Defaults to onCancel; set it when cancel does more than close. */
  onDismiss?: () => void
  destructive?: boolean
  confirmDisabled?: boolean
  children?: React.ReactNode
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  onDismiss = onCancel,
  destructive = false,
  confirmDisabled = false,
  children,
}: ConfirmModalProps) {
  const { t } = useLanguage()
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss

  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss.current()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      before?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[600] flex animate-[fadeIn_.15s_ease] items-center justify-center bg-forest/75 p-5">
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="surface-white w-full max-w-md rounded-2xl p-7 shadow-overlay outline-none"
      >
        <h2 id={titleId} className="font-display text-2xl font-bold">
          {title}
        </h2>
        {description && <p className="mt-2 leading-relaxed text-ink-muted">{description}</p>}
        {children && <div className="mt-5">{children}</div>}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row-reverse">
          <Button
            variant={destructive ? 'danger' : 'green'}
            onClick={onConfirm}
            disabled={confirmDisabled}
            className="sm:flex-1"
          >
            {confirmLabel}
          </Button>
          <Button variant="outline" onClick={onCancel} className="sm:flex-1">
            {cancelLabel ?? t('common.cancel')}
          </Button>
        </div>
      </div>
    </div>
  )
}
