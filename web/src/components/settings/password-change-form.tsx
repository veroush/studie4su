import { useState, type FormEvent } from 'react'
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter'
import { Button } from '@/components/common/button'
import { TextField } from '@/components/common/text-field'
import { useLanguage } from '@/lib/i18n/language-context'

interface PasswordChangeFormProps {
  onSubmit: (data: { currentPassword: string; newPassword: string }) => void
  pending?: boolean
}

export function PasswordChangeForm({ onSubmit, pending = false }: PasswordChangeFormProps) {
  const { t } = useLanguage()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (mismatch) return
    onSubmit({ currentPassword, newPassword })
  }

  return (
    <form onSubmit={handleSubmit}>
      <TextField
        variant="dark"
        label={t('settingsPage.currentPassword')}
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        autoComplete="current-password"
        required
      />
      <TextField
        variant="dark"
        label={t('settingsPage.newPassword')}
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        autoComplete="new-password"
        required
        className="mt-4"
      />
      <PasswordStrengthMeter password={newPassword} />
      <TextField
        variant="dark"
        label={t('settingsPage.confirmPassword')}
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        autoComplete="new-password"
        required
        error={mismatch ? t('settingsPage.passwordMismatch') : undefined}
        className="mt-4"
      />
      <Button type="submit" variant="gold" loading={pending} className="mt-5 max-sm:w-full">
        {pending ? t('settingsPage.passwordPending') : t('settingsPage.passwordSubmit')}
      </Button>
    </form>
  )
}
