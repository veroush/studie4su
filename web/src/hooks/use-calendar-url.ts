import type { OpenHouseEvent } from '@/components/open-houses/types'
import { googleCalendarUrl } from '@/lib/google-calendar'
import { useLanguage } from '@/lib/i18n/language-context'

/** Returns a function that builds the Google Calendar link for an open house, in the visitor's language. */
export function useCalendarUrl() {
  const { lang, t } = useLanguage()

  return (event: OpenHouseEvent) => {
    const description = lang === 'en' ? event.descriptionEn || event.description : event.description
    return googleCalendarUrl({
      title: t('openHouses.calendarEventTitlePrefix') + event.school,
      start: event.date,
      details: [description, t('openHouses.addedViaStudie4su')].filter(Boolean).join('\n\n'),
      location: event.isOnline ? t('openHouses.online') : (event.location ?? ''),
    })
  }
}
