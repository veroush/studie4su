// web/src/routes/forgot-password.tsx
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Mail } from 'lucide-react'
import { AuthLayout } from '../components/auth/auth-layout'
import { ApiBanner } from '../components/auth/api-banner'
import { SuccessStatePanel } from '../components/auth/success-state-panel'
import { Button, buttonClass } from '../components/common/button'
import { TextField } from '../components/common/text-field'
import { authClient } from '../lib/auth-client'
import { useLanguage } from '../lib/i18n/language-context'
import { usePageTitle } from '../hooks/use-page-title'
import { pageHead } from '../lib/page-head'

export const Route = createFileRoute('/forgot-password')({
  head: () => pageHead('Wachtwoord vergeten'),
  component: ForgotPassword,
})

function ForgotPassword() {
  const { t } = useLanguage()
  usePageTitle(t('auth.forgotPasswordTitle'))
  const quote = {
    text: t('auth.forgotPasswordQuoteText'),
    book: t('auth.forgotPasswordQuoteBook'),
    author: t('auth.forgotPasswordQuoteAuthor'),
  }

  function validateEmail(value: string) {
    if (!value) return t('auth.emailRequired')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t('auth.emailInvalid')
    return ''
  }

  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [apiError, setApiError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const err = validateEmail(email)
    setFieldError(err)
    if (err) return

    setPending(true)
    setApiError(null)

    // Never reveals whether the account exists — same silent-success
    // behavior as v1.
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: '/reset-password',
    })

    setPending(false)

    if (error) {
      setApiError(t('auth.forgotPasswordGenericError'))
      return
    }
    setSent(true)
  }

  return (
    <AuthLayout title={t('auth.forgotPasswordTitle')} subtitle={t('auth.forgotPasswordSubtitle')} quote={quote}>
      {apiError && <ApiBanner variant="error" message={apiError} />}

      {sent ? (
        <SuccessStatePanel title={t('auth.linkSent')} description={t('auth.linkSentDescription')} />
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <TextField
            label={t('auth.emailAddressLabel')}
            icon={Mail}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="jouw@email.com"
            required
            error={fieldError}
          />
          <Button type="submit" size="lg" loading={pending} className="mt-5 w-full">
            {t('auth.sendResetLink')}
          </Button>
        </form>
      )}

      <Link to="/login" className={buttonClass({ variant: 'quiet', className: 'mt-6 px-0!' })}>
        {t('auth.backToLogin')}
      </Link>
    </AuthLayout>
  )
}
