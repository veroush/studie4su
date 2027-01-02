import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { authClient } from './auth-client'
import { auth } from './auth'
import { readSession } from './session-cache'

export const getSession = createIsomorphicFn()
  .server(async () => {
    const request = getRequest()
    const session = await auth.api.getSession({ headers: request.headers })
    return session ?? null
  })
  .client(() => readSession(() => authClient.getSession()))