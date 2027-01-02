import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { AuthLayout } from '../components/auth/auth-layout'
import { AuthForm } from '../components/auth/auth-form'
import { authClient } from '../lib/auth-client'
import { useLanguage } from '../lib/i18n/language-context'
import { usePageTitle } from '../hooks/use-page-title'
import { pageHead } from '../lib/page-head'

type AuthMode = 'login' | 'register'

export const Route = createFileRoute('/login')({
  head: () => pageHead('Inloggen'),
  component: Login,
  validateSearch: (search: Record<string, unknown>): { redirect?: string; mode?: 'register' } => ({
    mode: search.mode === 'register' ? 'register' : undefined,
    // Only paths on this site: '/x' is fine, '//other.site' and full URLs are not.
    redirect:
      typeof search.redirect === 'string' && /^\/(?![/\\])/.test(search.redirect) ? search.redirect : undefined,
  }),
})

function Login() {
  const { redirect, mode: initialMode } = Route.useSearch()
  const router = useRouter()
  const { t } = useLanguage()
  const [mode, setMode] = useState<AuthMode>(initialMode ?? 'login')
  usePageTitle(mode === 'login' ? t('auth.loginButton') : t('auth.registerButton'))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const quotes: Record<AuthMode, { text: string; book: string; author: string }> = {
    login: {
      text: t('auth.loginQuoteText'),
      book: t('auth.loginQuoteBook'),
      author: t('auth.loginQuoteAuthor'),
    },
    register: {
      text: t('auth.registerQuoteText'),
      book: t('auth.registerQuoteBook'),
      author: t('auth.registerQuoteAuthor'),
    },
  }

  function handleModeChange(next: AuthMode) {
    setError(null)
    setMode(next)
  }

  function resolveDestination(role?: string) {
    if (redirect) return redirect
    return role === 'admin' ? '/admin/dashboard' : '/'
  }

  async function handleSubmit(values: { name?: string; email: string; password: string }) {
    setError(null)
    setPending(true)

    if (mode === 'login') {
      const { data, error: authError } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      })

      setPending(false)

      if (authError) {
        setError(t('auth.loginError'))
        return
      }

      router.history.push(resolveDestination(data?.user?.role))
      return
    }

    const { data, error: authError } = await authClient.signUp.email({
      name: values.name ?? '',
      email: values.email,
      password: values.password,
    })

    setPending(false)

    if (authError) {
      setError(
        authError.message?.toLowerCase().includes('already')
          ? t('auth.registerEmailInUseError')
          : t('auth.registerGenericError'),
      )
      return
    }

    // New sign-ups always default to role "student" (see auth.ts additionalFields),
    // so this never resolves to /admin/dashboard for a fresh registration.
    router.history.push(resolveDestination(data?.user?.role))
  }

  return (
    <AuthLayout
      title={mode === 'login' ? t('auth.loginWelcome') : t('auth.registerWelcome')}
      subtitle={mode === 'login' ? t('auth.loginSubtitle') : t('auth.registerSubtitle')}
      quote={quotes[mode]}
    >
      <AuthForm mode={mode} onModeChange={handleModeChange} onSubmit={handleSubmit} pending={pending} error={error} />
    </AuthLayout>
  )
}