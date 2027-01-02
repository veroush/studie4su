import { ConfirmModal } from '@/components/common/confirm-modal'
import { useLanguage } from '@/lib/i18n/language-context'

interface LeaveConfirmModalProps {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
  /** Escape: stay on the page. */
  onDismiss: () => void
}

// Preset copy over the generic ConfirmModal — shown when navigating
// away would lose the current comparison selection.
export function LeaveConfirmModal({ open, onConfirm, onCancel, onDismiss }: LeaveConfirmModalProps) {
  const { t } = useLanguage()
  return (
    <ConfirmModal
      open={open}
      title={t('compare.leaveTitle')}
      description={t('compare.leaveDesc')}
      confirmLabel={t('compare.leaveConfirm')}
      cancelLabel={t('compare.leaveCancel')}
      onConfirm={onConfirm}
      onCancel={onCancel}
      onDismiss={onDismiss}
    />
  )
}
