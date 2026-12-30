import { type Query, type QueryClient, queryOptions } from '@tanstack/react-query'
import { createIsomorphicFn } from '@tanstack/react-start'
import type { OpenHouseEvent } from '@/components/open-houses/types'

// Queries used by more than one page, or already started when a link is hovered (route loaders).

const FIVE_MINUTES = 5 * 60_000

export interface SchoolListItem {
  id: string
  name: string
  shortName: string | null
  type: string
  location: string | null
  imageUrl: string | null
  description: string | null
  descriptionEn: string | null
  _count: { programs: number }
}

interface TeamMember {
  name: string
  role: string
  roleEn?: string
  bio: string
  bioEn?: string
  image: string
}

export interface AboutContent {
  hero: {
    p1: string
    p2: string
    p3: string
    p4: string
    p1En?: string
    p2En?: string
    p3En?: string
    p4En?: string
  }
  team: TeamMember[]
}

interface QuizOption {
  id: string
  text: string
  textEn: string | null
}

export interface QuizQuestionApi {
  id: string
  text: string
  textEn: string | null
  type: string
  orderIndex: number
  questionKey: string
  options: QuizOption[]
}

const fetchSchools = createIsomorphicFn()
  .server(async () => {
    const { getSchoolsList } = await import('@/server/routes/schools')
    return getSchoolsList()
  })
  .client(async () => {
    const res = await fetch('/api/schools')
    if (!res.ok) throw new Error('Failed to fetch schools')
    return res.json()
  })

const fetchOpenHouses = createIsomorphicFn()
  .server(async () => {
    const { getOpenHousesList } = await import('@/server/routes/open-houses')
    return getOpenHousesList()
  })
  .client(async () => {
    const res = await fetch('/api/openhouses')
    if (!res.ok) throw new Error('Failed to fetch open houses')
    return res.json()
  })

export const schoolsQuery = queryOptions({
  queryKey: ['schools'],
  queryFn: () => fetchSchools() as Promise<SchoolListItem[]>,
  staleTime: FIVE_MINUTES,
})

// Short: the list also says whether you are registered, and how many others are.
export const openHousesQuery = queryOptions({
  queryKey: ['openhouses'],
  queryFn: () => fetchOpenHouses() as Promise<OpenHouseEvent[]>,
  staleTime: 30_000,
})

export const aboutQuery = queryOptions({
  queryKey: ['about'],
  queryFn: async (): Promise<AboutContent> => {
    const res = await fetch('/api/about')
    if (!res.ok) throw new Error('About content not found')
    return res.json()
  },
  retry: false,
  staleTime: FIVE_MINUTES,
})

export const quizQuestionsQuery = queryOptions({
  queryKey: ['quiz-questions'],
  queryFn: async (): Promise<QuizQuestionApi[]> => {
    const res = await fetch('/api/quiz/questions')
    if (!res.ok) throw new Error('Failed to fetch quiz questions')
    return res.json()
  },
  staleTime: FIVE_MINUTES,
})

/** For one school or program. Favorites stores null when it can't load one: never treat that as fresh. */
export const detailStaleTime = (query: Pick<Query, 'state'>) => (query.state.data ? FIVE_MINUTES : 0)

/** After an admin saves something: the public pages must not keep showing the remembered version. */
export function refreshPublicData(queryClient: QueryClient, changed: 'catalogue' | 'openHouses' | 'about') {
  const keys = {
    catalogue: ['schools', 'school', 'program', 'openhouses', 'openHouses'],
    openHouses: ['openhouses', 'openHouses', 'openhouse'],
    about: ['about'],
  }[changed]
  for (const key of keys) void queryClient.invalidateQueries({ queryKey: [key] })
}
