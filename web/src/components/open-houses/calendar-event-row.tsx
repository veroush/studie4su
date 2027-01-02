import { FavoriteButton } from '@/components/common/favorite-button'
import { CalendarPlus, MapPin, Clock } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/language-context'
import { translations } from '@/lib/i18n/translations'

interface CalendarEventRowProps {
  event: {
    id: string
    title: string
    date: string
    isOnline: boolean
    location?: string | null
    description?: string | null
    descriptionEn?: string | null
    school?: string
  }
  isFavorited?: boolean
  isRegistered?: boolean
  calendarUrl?: string
  onRegisterToggle?: () => void
  onFavoriteToggle?: (favorited: boolean) => void
}

export function CalendarEventRow({
  event,
  isFavorited = false,
  isRegistered = false,
  calendarUrl,
  onRegisterToggle,
  onFavoriteToggle,
}: CalendarEventRowProps) {
  const { lang, t } = useLanguage()
  const monthsShort = translations[lang].openHouses.monthsShort
  const date = new Date(event.date)
  const description = lang === 'en' ? event.descriptionEn || event.description : event.description
  const timeLabel = date.toLocaleTimeString(lang === 'en' ? 'en-US' : 'nl-NL', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-gradient-to-br from-[#f0fdf4] to-[rgba(220,252,231,0.5)] p-4 transition-shadow hover:shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)] sm:flex-row">
      <div className="flex h-20 w-20 flex-shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#16a34a] to-[#15803d] text-white shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)]">
        <div className="text-2xl font-bold leading-none">{date.getDate()}</div>
        <div className="mt-1 text-xs leading-none">{monthsShort[date.getMonth()]}</div>
      </div>

      <div className="flex-1">
        <div className="mb-2 flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-[#111827]">{event.school ?? event.title}</h3>
          <FavoriteButton
            type="openhouse"
            itemId={event.id}
            initialFavorited={isFavorited}
            onToggle={onFavoriteToggle}
            variant="inline"
          />
        </div>

        <div className="mb-3 flex flex-wrap gap-3 text-sm text-[#4b5563]">
          <span className="flex items-center gap-1.5"><Clock size={14} className="flex-shrink-0" /> {timeLabel}</span>
          <span className="flex items-center gap-1.5"><MapPin size={14} className="flex-shrink-0" /> {event.isOnline ? t('openHouses.online') : event.location}</span>
        </div>

        {description && (
          <p className="mb-3 text-sm leading-relaxed text-[#4b5563]">{description}</p>
        )}

        {isRegistered && calendarUrl && (
          <a
            href={calendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#15803d] font-semibold text-[#15803d] transition-colors hover:bg-[#f0fdf4] mb-2 mr-3 px-5 py-2 text-sm"
          >
            <CalendarPlus size={16} className="flex-shrink-0" aria-hidden="true" /> {t('openHouses.addToGoogleCalendar')}
          </a>
        )}
        {onRegisterToggle && (
          <button
            type="button"
            onClick={onRegisterToggle}
            className={
              isRegistered
                ? 'rounded-lg border-2 border-[#dc2626] bg-transparent px-5 py-2 text-sm font-semibold text-[#dc2626] transition-colors hover:bg-[#fef2f2]'
                : 'rounded-lg bg-gradient-to-r from-[#16a34a] to-[#15803d] px-5 py-2 text-sm font-semibold text-white shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)] transition-colors hover:from-[#15803d] hover:to-[#166534]'
            }
          >
            {isRegistered ? t('openHouses.unregister') : t('openHouses.register')}
          </button>
        )}
      </div>
    </div>
  )
}