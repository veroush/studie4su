
import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import { AuthLayout } from '../components/auth/auth-layout'
import { ApiBanner } from '../components/auth/api-banner'
import { SuccessStatePanel } from '../components/auth/success-state-panel'
import { PasswordStrengthMeter } from '../components/auth/password-strength-meter'
import { Button, buttonClass } from '../components/common/button'
import { TextField } from '../components/common/text-field'
import { authClient } from '../lib/auth-client'
import { useLanguage } from '../lib/i18n/language-context'
import { usePageTitle } from '../hooks/use-page-title'
import { pageHead } from '../lib/page-head'

export const Route = createFileRoute('/reset-password')({
  head: () => pageHead('Nieuw wachtwoord'),
  component: ResetPassword,
  validateSearch: (search: Record<string, unknown>): { token?: string; error?: string } => ({
    token: typeof search.token === 'string' ? search.token : undefined,
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
})

type PageState = 'invalid' | 'form' | 'success'

function ResetPassword() {
  const { token, error } = Route.useSearch()
  const navigate = useNavigate()
  const { t } = useLanguage()
  usePageTitle(t('auth.resetPasswordTitle'))

  const quote = {
    text: t('auth.resetPasswordQuoteText'),
    book: t('auth.resetPasswordQuoteBook'),
    author: '',
  }

  // No separate validate-token endpoint exists in Better Auth — the token
  // is only actually checked when resetPassword() is called. Missing token
  // or a redirect-time ?error=INVALID_TOKEN goes straight to invalid;
  // everything else goes straight to the form.
  const [state, setState] = useState<PageState>(
    !token || error === 'INVALID_TOKEN' ? 'invalid' : 'form',
  )

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pwError, setPwError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [apiError, setApiError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (state !== 'success') return
    const id = setTimeout(() => navigate({ to: '/login' }), 3000)
    return () => clearTimeout(id)
  }, [state, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPwError('')
    setConfirmError('')
    setApiError(null)

    if (!password) {
      setPwError(t('auth.passwordRequired'))
      return
    }
    if (password.length < 8) {
      setPwError(t('auth.passwordTooShort'))
      return
    }
    if (password !== confirm) {
      setConfirmError(t('auth.passwordsDontMatch'))
      return
    }
    if (!token) {
      setState('invalid')
      return
    }

    setPending(true)
    const { error: resetError } = await authClient.resetPassword({
      newPassword: password,
      token,
    })
    setPending(false)

    if (resetError) {
      if (resetError.code === 'INVALID_TOKEN') setState('invalid')
      else setApiError(t('auth.forgotPasswordGenericError'))
      return
    }
    setState('success')
  }

  return (
    <AuthLayout title={t('auth.resetPasswordTitle')} subtitle={t('auth.resetPasswordSubtitle')} quote={quote}>
      {state === 'invalid' && (
        <>
          <ApiBanner variant="info" message={t('auth.linkExpired')} />
          <Link to="/forgot-password" className={buttonClass({ size: 'lg' })}>
            {t('auth.requestNewLink')}
          </Link>
        </>
      )}

      {state === 'form' && (
        <>
          {apiError && <ApiBanner variant="error" message={apiError} />}
          <form onSubmit={handleSubmit} noValidate>
            <TextField
              label={t('auth.newPasswordLabel')}
              icon={Lock}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              error={pwError}
            />
            <PasswordStrengthMeter password={password} />
            <TextField
              label={t('auth.confirmPasswordLabel')}
              icon={Lock}
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              error={confirmError}
              className="mt-5"
            />
            <Button type="submit" size="lg" loading={pending} className="mt-6 w-full">
              {t('auth.savePassword')}
            </Button>
          </form>
        </>
      )}

      {state === 'success' && (
        <SuccessStatePanel
          title={t('auth.passwordChanged')}
          description={t('auth.passwordChangedDescription')}
          action={
            <Link to="/login" className={buttonClass()}>
              {t('auth.goToLogin')}
            </Link>
          }
        />
      )}
    </AuthLayout>
  )
}
