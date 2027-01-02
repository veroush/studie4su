import { describe, expect, it } from 'vitest'
import { googleCalendarUrl } from './google-calendar'

describe('googleCalendarUrl', () => {
  it('prefills title, one-hour UTC time range, details and location', () => {
    const url = new URL(
      googleCalendarUrl({
        title: 'Open Dag – AdeKUS & IOL',
        start: '2027-02-13T13:00:00.000Z',
        details: 'Regel 1\n\nRegel 2 #1',
        location: 'Leysweg 86, Paramaribo',
      }),
    )
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(url.searchParams.get('action')).toBe('TEMPLATE')
    expect(url.searchParams.get('text')).toBe('Open Dag – AdeKUS & IOL')
    expect(url.searchParams.get('dates')).toBe('20270213T130000Z/20270213T140000Z')
    expect(url.searchParams.get('details')).toBe('Regel 1\n\nRegel 2 #1')
    expect(url.searchParams.get('location')).toBe('Leysweg 86, Paramaribo')
  })

  it('rolls over midnight correctly', () => {
    const url = new URL(
      googleCalendarUrl({ title: 'x', start: '2027-02-28T23:30:00.000Z', details: '', location: '' }),
    )
    expect(url.searchParams.get('dates')).toBe('20270228T233000Z/20270301T003000Z')
  })
})
