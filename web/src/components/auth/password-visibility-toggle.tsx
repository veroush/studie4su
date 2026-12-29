import { Eye, EyeOff } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/language-context'

interface PasswordVisibilityToggleProps {
  visible: boolean
  onToggle: () => void
}

/** Sits at the right end of a password input (see common/text-field.tsx). */
export function PasswordVisibilityToggle({ visible, onToggle }: PasswordVisibilityToggleProps) {
  const { t } = useLanguage()
  const Icon = visible ? EyeOff : Eye
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
      className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-lg opacity-70 transition-opacity duration-150 hover:opacity-100 focus-visible:-outline-offset-4 focus-visible:opacity-100"
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  )
}
