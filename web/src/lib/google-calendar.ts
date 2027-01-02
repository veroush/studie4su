interface CalendarEvent {
  title: string
  start: string
  details: string
  location: string
}

// Open houses have no end time in the database, so every event lasts one hour.
const DURATION_MS = 60 * 60 * 1000

const toGCal = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '')

/** Link to a prefilled Google Calendar event; the visitor saves it in their own calendar. */
export function googleCalendarUrl({ title, start, details, location }: CalendarEvent) {
  const startDate = new Date(start)
  const endDate = new Date(startDate.getTime() + DURATION_MS)

  return (
    'https://calendar.google.com/calendar/render' +
    '?action=TEMPLATE' +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${toGCal(startDate)}/${toGCal(endDate)}` +
    `&details=${encodeURIComponent(details)}` +
    `&location=${encodeURIComponent(location)}` +
    '&sf=true'
  )
}
