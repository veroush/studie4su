import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Mail, User, Lock } from 'lucide-react'
import { Button, buttonClass } from '@/components/common/button'
import { TextField } from '@/components/common/text-field'
import { PasswordStrengthMeter } from './password-strength-meter'
import { ApiBanner } from './api-banner'
import { useLanguage } from '@/lib/i18n/language-context'

type AuthMode = 'login' | 'register'

interface AuthFormValues {
  name?: string
  email: string
  password: string
}

interface AuthFormProps {
  mode: AuthMode
  onModeChange: (mode: AuthMode) => void
  onSubmit: (values: AuthFormValues) => void
  pending?: boolean
  error?: string | null
}

export function AuthForm({ mode, onModeChange, onSubmit, pending = false, error }: AuthFormProps) {
  const { t } = useLanguage()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit(mode === 'register' ? { name, email, password } : { email, password })
  }

  return (
    <>
      {error && <ApiBanner variant="error" message={error} />}

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <TextField
            label={t('auth.nameLabel')}
            icon={User}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
            className="mb-5"
          />
        )}
        <TextField
          label={t('auth.emailLabel')}
          icon={Mail}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          className="mb-5"
        />
        <TextField
          label={t('auth.passwordLabel')}
          icon={Lock}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          required
        />
        {mode === 'register' && <PasswordStrengthMeter password={password} />}

        {mode === 'login' && (
          <div className="mt-1 text-right">
            <Link to="/forgot-password" className={buttonClass({ variant: 'quiet', size: 'sm', className: '-mr-3.5' })}>
              {t('auth.forgotPassword')}
            </Link>
          </div>
        )}

        <Button type="submit" size="lg" loading={pending} className="mt-4 w-full">
          {mode === 'login' ? t('auth.loginButton') : t('auth.registerButton')}
        </Button>
      </form>

      <div className="mt-8 flex flex-wrap items-center gap-x-1 border-t border-cream-line pt-5">
        <p className="text-ink-muted">{mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}</p>
        <Button
          variant="quiet"
          onClick={() => onModeChange(mode === 'login' ? 'register' : 'login')}
          className="px-2! text-base!"
        >
          {mode === 'login' ? t('auth.createOne') : t('auth.switchToLogin')}
        </Button>
      </div>

      <Link to="/" className={buttonClass({ variant: 'quiet', className: 'px-0!' })}>
        {t('auth.backToHome')}
      </Link>
    </>
  )
}
