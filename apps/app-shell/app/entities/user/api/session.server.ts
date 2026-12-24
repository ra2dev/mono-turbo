import { createContext, type MiddlewareFunction, redirect } from 'react-router'
import { auth } from './auth.server'

export type User = { id: string; name: string; email: string }

export const userContext = createContext<User | null>(null)

/** Sends visitors without a session to `loginPath`, except on `publicPaths`. */
export function requireUser({
  publicPaths,
  loginPath,
}: {
  publicPaths: string[]
  loginPath: string
}): MiddlewareFunction<Response> {
  return async ({ request, context, url }, next) => {
    if (publicPaths.includes(url.pathname)) return next()

    const { response: session, headers } = await auth.api.getSession({
      headers: request.headers,
      returnHeaders: true,
    })
    if (!session) {
      const target = new URLSearchParams({
        redirectTo: url.pathname + url.search,
      })
      throw redirect(`${loginPath}?${target}`)
    }

    const { id, name, email } = session.user
    context.set(userContext, { id, name, email })

    const response = await next()
    // Better Auth extends a session that is in use.
    for (const cookie of headers.getSetCookie()) {
      response.headers.append('Set-Cookie', cookie)
    }
    return response
  }
}
