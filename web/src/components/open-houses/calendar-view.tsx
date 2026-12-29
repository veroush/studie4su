import { CalendarEventRow } from './calendar-event-row'
import type { OpenHouseEvent } from './types'
import { useLanguage } from '@/lib/i18n/language-context'
import { translations } from '@/lib/i18n/translations'

interface CalendarViewProps {
  events: OpenHouseEvent[]
  onRegisterToggle: (event: OpenHouseEvent) => void
  pendingId?: string
}

function groupByMonth(events: OpenHouseEvent[]) {
  const map = new Map<string, OpenHouseEvent[]>()
  events.forEach((event) => {
    const key = event.date.slice(0, 7)
    const bucket = map.get(key) ?? []
    bucket.push(event)
    map.set(key, bucket)
  })
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
}

export function CalendarView({ events, onRegisterToggle, pendingId }: CalendarViewProps) {
  const { lang } = useLanguage()
  const months = translations[lang].openHouses.months
  const grouped = groupByMonth(events)

  return (
    <div className="flex flex-col gap-10">
      {grouped.map(([key, monthEvents]) => {
        const [year, month] = key.split('-').map(Number)
        return (
          <section key={key}>
            <h2 className="font-display text-2xl font-bold lining-nums md:text-[1.75rem]">
              {months[month - 1]} {year}
            </h2>
            <ul className="mt-4 rounded-2xl border border-cream-line bg-white px-6">
              {[...monthEvents]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((event) => (
                  <CalendarEventRow
                    key={event.id}
                    event={event}
                    onRegisterToggle={() => onRegisterToggle(event)}
                    registerPending={pendingId === event.id}
                  />
                ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
