import { FavoriteButton } from '@/components/common/favorite-button'
import { isUpcoming } from '@/lib/event-date'
import { useLanguage } from '@/lib/i18n/language-context'
import { DateTile } from './date-tile'
import { EventMeta, EventRegistration, PastLabel } from './event-details'
import type { OpenHouseEvent } from './types'

interface CalendarEventRowProps {
  event: OpenHouseEvent
  onRegisterToggle: () => void
  registerPending?: boolean
}

export function CalendarEventRow({ event, onRegisterToggle, registerPending }: CalendarEventRowProps) {
  const { lang } = useLanguage()
  const past = !isUpcoming(event.date)
  const description = lang === 'en' ? event.descriptionEn || event.description : event.description

  return (
    <li className="flex flex-col gap-4 border-t border-cream-line py-6 first:border-t-0 sm:flex-row sm:gap-6">
      <DateTile date={event.date} muted={past} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-h-11 flex-wrap items-center gap-3">
            <h3 className="font-display text-card font-bold">{event.school}</h3>
            {past && <PastLabel />}
          </div>
          <FavoriteButton type="openhouse" itemId={event.id} variant="inline" />
        </div>
        <div className="mt-1">
          <EventMeta event={event} />
        </div>
        {description && <p className="mt-3 max-w-[44rem] leading-relaxed text-ink-muted">{description}</p>}
        <div className="mt-4 empty:hidden">
          <EventRegistration
            event={event}
            onToggle={onRegisterToggle}
            pending={registerPending}
            className="sm:max-w-sm"
          />
        </div>
      </div>
    </li>
  )
}
