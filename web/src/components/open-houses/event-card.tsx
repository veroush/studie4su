import { FavoriteButton } from '@/components/common/favorite-button'
import { SchoolImage } from '@/components/common/school-image'
import { isUpcoming } from '@/lib/event-date'
import { useLanguage } from '@/lib/i18n/language-context'
import { DateTile } from './date-tile'
import { EventMeta, EventRegistration, PastLabel } from './event-details'
import type { OpenHouseEvent } from './types'

interface EventCardProps {
  event: OpenHouseEvent
  onRegisterToggle: () => void
  registerPending?: boolean
  /** The event a link on another page pointed at. */
  highlighted?: boolean
}

export function EventCard({ event, onRegisterToggle, registerPending, highlighted = false }: EventCardProps) {
  const { lang, t } = useLanguage()
  const past = !isUpcoming(event.date)
  const description =
    (lang === 'en' ? event.descriptionEn || event.description : event.description) ||
    (event.isOnline
      ? t('openHouses.descriptionOnline')
      : t('openHouses.descriptionVisit', { school: event.school }))

  return (
    <article
      id={event.id}
      className={`relative flex scroll-mt-24 flex-col overflow-hidden rounded-2xl border bg-white text-ink ${
        highlighted ? 'border-gold ring-2 ring-gold' : 'border-cream-line'
      }`}
    >
      <div className="relative">
        <SchoolImage
          src={event.schoolImageUrl}
          name={event.school}
          className={`h-48 border-b border-cream-line ${past ? 'opacity-55 grayscale' : ''}`}
        />
        <DateTile date={event.date} muted={past} className="absolute -bottom-7 left-6 shadow-rest" />
        <FavoriteButton type="openhouse" itemId={event.id} className="absolute right-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col p-6 pt-11">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold">{event.school}</h2>
          {past && <PastLabel />}
        </div>
        <div className="mt-3">
          <EventMeta event={event} />
        </div>
        <p className="mt-4 leading-relaxed text-ink-muted">{description}</p>
        <div className="mt-auto pt-6 empty:hidden">
          <EventRegistration event={event} onToggle={onRegisterToggle} pending={registerPending} className="w-full" />
        </div>
      </div>
    </article>
  )
}
