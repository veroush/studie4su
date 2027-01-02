import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { getContext } from './integrations/tanstack-query/root-provider'
import { onSessionCleared } from './lib/session-cache'

export function getRouter() {
  const context = getContext()

  const router = createTanStackRouter({
    routeTree,
    context,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    defaultViewTransition: true,
  })

  setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient })

  // Someone else may be logged in now: refresh what depends on the user.
  if (typeof window !== 'undefined') {
    onSessionCleared(() => {
      for (const key of ['favorites', 'openhouses', 'openHouses']) {
        context.queryClient.invalidateQueries({ queryKey: [key] })
      }
    })
  }

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
