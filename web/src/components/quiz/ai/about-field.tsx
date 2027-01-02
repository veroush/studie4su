import { useId } from 'react'
import { useLanguage } from '@/lib/i18n/language-context'

// Zelfde limiet als ABOUT_MAX op de server (server/ai-quiz/prompts.ts).
const ABOUT_MAX = 300

interface AboutFieldProps {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  /** The surface this sits on. */
  variant?: 'light' | 'dark'
  disabled?: boolean
}

/** Optional text in the student's own words, for Studi to interpret. */
export function AboutField({ label, placeholder, value, onChange, variant = 'light', disabled }: AboutFieldProps) {
  const { t } = useLanguage()
  const id = useId()
  const dark = variant === 'dark'
  const muted = dark ? 'text-sage' : 'text-ink-muted'
  return (
    <div>
      <label htmlFor={id} className={`font-semibold ${dark ? 'text-cream' : 'text-ink'}`}>
        {label} <span className={`font-normal ${muted}`}>{t('aiQuiz.optional')}</span>
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={ABOUT_MAX}
        rows={3}
        disabled={disabled}
        className={`mt-2 block w-full resize-y rounded-lg border px-3.5 py-2.5 text-base leading-relaxed transition-colors duration-150 focus-visible:outline-offset-0 ${
          dark
            ? 'border-white/35 bg-white/[0.06] text-cream placeholder:text-sage hover:border-white/55 focus-visible:border-gold'
            : 'border-ink-muted/70 bg-white text-ink placeholder:text-ink-muted hover:border-ink-muted focus-visible:border-green'
        }`}
      />
      <p className={`mt-1 text-right text-sm ${muted}`}>
        {value.length}/{ABOUT_MAX}
      </p>
    </div>
  )
}
