import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouteContext,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import { useEffect } from 'react'

import TanStackQueryDevtools from '../integrations/tanstack-query/devtools'
import { LanguageProvider } from '@/lib/i18n/language-context'
import { ToastHost } from '@/components/common/toast'
import { ScrollProgress } from '@/components/common/scroll-progress'
import { ChatWidget } from '@/components/ai/chat-widget'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'
import { getSession } from '@/lib/get-session'
import { seedSession } from '@/lib/session-cache'

type SessionData = Awaited<ReturnType<typeof getSession>>

interface MyRouterContext {
  queryClient: QueryClient
  session: SessionData
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  beforeLoad: async () => {
    const session = await getSession()
    return { session }
  },
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Studie4SU: vind jouw studie in Suriname',
      },
      {
        name: 'description',
        content:
          'Vergelijk scholen en opleidingen in Suriname, bekijk open dagen en doe de gratis studiekeuzequiz.',
      },
      {
        name: 'theme-color',
        content: '#0d2b1f',
      },
    ],
    links: [
      {
        rel: 'icon',
        href: '/favicon.ico',
        sizes: 'any',
      },
      {
        rel: 'apple-touch-icon',
        href: '/logo192.png',
      },
      {
        rel: 'manifest',
        href: '/manifest.json',
      },
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'preconnect',
        href: 'https://fonts.googleapis.com',
      },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;900&family=DM+Sans:wght@300;400;500;600&display=swap',
      },
    ],
  }),
  shellComponent: RootDocument,
})

// The server already looked up the session for this page, so the first click doesn't have to.
function SessionSeed() {
  const { session } = useRouteContext({ from: '__root__' })
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the session the page was loaded with
  useEffect(() => seedSession(session), [])
  return null
}

function VisitPing() {
  useEffect(() => {
    fetch('/api/track/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'visit' }),
    }).catch(() => {})
  }, [])
  return null
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <head>
        <HeadContent />
      </head>
      <body>
        <LanguageProvider>
          {children}
          <SessionSeed />
          <VisitPing />
          <ScrollProgress />
          <ToastHost />
          <ChatWidget />
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
            TanStackQueryDevtools,
          ]}
        />
        </LanguageProvider>
        <Scripts />
      </body>
    </html>
  )
}