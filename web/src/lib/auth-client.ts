import { createAuthClient } from 'better-auth/react'
import { inferAdditionalFields } from 'better-auth/client/plugins'
import type { auth } from './auth'
import { clearSession } from './session-cache'

export const authClient = createAuthClient({
  baseURL: typeof window === 'undefined'
    ? (process.env.WEB_URL ?? 'http://localhost:3000')
    : undefined,
  plugins: [inferAdditionalFields<typeof auth>()],
  fetchOptions: {
    // Login, logout and profile changes: runs before signIn() etc. return, so the next page is right.
    onSuccess: ({ request }) => {
      if (request.method?.toUpperCase() !== 'GET') clearSession()
    },
  },
})