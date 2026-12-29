type ApiBannerVariant = 'error' | 'info' | 'success'

interface ApiBannerProps {
  variant?: ApiBannerVariant
  message: string
}

const variantClasses: Record<ApiBannerVariant, string> = {
  error: 'bg-danger-tint text-danger border-danger/30',
  success: 'bg-green-tint text-green-deep border-green/30',
  info: 'bg-gold-tint text-ink border-gold/50',
}

export function ApiBanner({ variant = 'error', message }: ApiBannerProps) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      data-variant={variant}
      className={`mb-5 rounded-lg border px-4 py-3 text-sm font-medium ${variantClasses[variant]}`}
    >
      <p>{message}</p>
    </div>
  )
}
