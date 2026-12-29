import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { LogOut, Trash2 } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { buttonClass } from '@/components/common/button'
import { ConfirmModal } from '@/components/common/confirm-modal'
import { TextField } from '@/components/common/text-field'
import { Card, CardBlock, CardDivider } from '@/components/settings/settings-card'
import { useLanguage } from '@/lib/i18n/language-context'

export function DangerZoneCard() {
  const { t } = useLanguage()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleLogout() {
    await authClient.signOut()
    navigate({ to: '/login' })
  }

  function openModal() {
    setPassword('')
    setError('')
    setConfirmOpen(true)
  }

  async function handleDelete() {
    setDeleting(true)
    setError('')
    const { error: deleteError } = await authClient.deleteUser({ password })
    setDeleting(false)
    if (deleteError) {
      setError(deleteError.message ?? t('settingsPage.deletePasswordError'))
      return
    }
    navigate({ to: '/' })
  }

  return (
    <Card variant="danger">
      <CardBlock>
        <h3 className="font-semibold text-cream mb-1">
          {t('settingsPage.logoutLabel')}
        </h3>
        <p className="text-sm text-sage mb-4">
          {t('settingsPage.logoutDescription')}
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className={buttonClass({ variant: 'outline-dark' })}
        >
          <LogOut size={16} /> {t('settingsPage.logoutLabel')}
        </button>
      </CardBlock>

      <CardDivider />

      <CardBlock>
        <h3 className="font-semibold text-danger-soft mb-1">
          {t('settingsPage.deleteAccountLabel')}
        </h3>
        <p className="text-sm text-sage mb-4">
          {t('settingsPage.deleteAccountDescription')}
        </p>
        <button
          type="button"
          onClick={openModal}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-danger-soft/50 px-5 py-2.5 text-sm font-semibold text-danger-soft transition-colors duration-150 hover:border-danger-soft hover:bg-danger-soft/10"
        >
          <Trash2 size={16} /> {t('settingsPage.deleteAccountLabel')}
        </button>
      </CardBlock>

      <ConfirmModal
        open={confirmOpen}
        title={t('settingsPage.deleteConfirmTitle')}
        description={t('settingsPage.deleteConfirmDescription')}
        confirmLabel={deleting ? t('settingsPage.deleteConfirmPending') : t('settingsPage.deleteConfirmButton')}
        cancelLabel={t('settingsPage.cancel')}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
        destructive
        confirmDisabled={password.length === 0 || deleting}
      >
        <TextField
          label={t('settingsPage.passwordFieldLabel')}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          error={error}
        />
      </ConfirmModal>
    </Card>
  )
}
