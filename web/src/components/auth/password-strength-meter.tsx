import { useLanguage } from '@/lib/i18n/language-context'

interface PasswordStrengthMeterProps {
  password: string
}

function getStrength(password: string, labels: string[]): { score: number; label: string } {
  if (password.length === 0) return { score: 0, label: '' }

  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  return { score, label: labels[score] }
}

const barColors = ['bg-[#d9503f]', 'bg-[#d9503f]', 'bg-gold', 'bg-[#4aa574]', 'bg-green']

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const { t } = useLanguage()
  const labels = [
    t('auth.passwordStrengthWeak'),
    t('auth.passwordStrengthWeak'),
    t('auth.passwordStrengthFair'),
    t('auth.passwordStrengthStrong'),
    t('auth.passwordStrengthVeryStrong'),
  ]
  const { score, label } = getStrength(password, labels)

  if (password.length === 0) return null

  return (
    <div role="status" className="mt-2 flex items-center gap-3 text-sm">
      <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-current/15">
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-250 ${barColors[score]}`}
          style={{ width: `${(score / 4) * 100}%` }}
        />
      </div>
      <span>{label}</span>
    </div>
  )
}