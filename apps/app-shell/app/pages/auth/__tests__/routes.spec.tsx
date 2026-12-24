import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MiddlewareFunction,
  RouterContextProvider,
} from 'react-router'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import {
  createAuth,
  requireUser,
  userContext,
} from '../../../entities/user/index.server'
import { redirectTarget } from '../model/redirect-target'
import { action, loader } from '../ui/login.route'
import { action as logout } from '../ui/logout.route'

// A real Postgres, in process, built by the committed migrations.
vi.mock('../../../shared/db/client.server', async () => {
  const schema = await import('../../../shared/db/schema')
  return { db: drizzle(new PGlite(), { schema }) }
})

const origin = 'http://localhost:3000'
const email = 'ada@example.com'
const password = 'correct horse battery'

beforeAll(async () => {
  const { db } = await import('../../../shared/db/client.server')
  await migrate(db as unknown as Parameters<typeof migrate>[0], {
    migrationsFolder: resolve(import.meta.dirname, '../../../../drizzle'),
  })
  await createAuth({ allowSignUp: true }).api.signUpEmail({
    body: { email, password, name: 'Ada' },
  })
})

function args(path: string, init?: RequestInit) {
  const request = new Request(new URL(path, origin), init)
  return {
    request,
    url: new URL(request.url),
    params: {},
    context: new RouterContextProvider(),
  } as unknown as ActionFunctionArgs & LoaderFunctionArgs
}

const signIn = (body: Record<string, string>, path = '/login') =>
  action(
    args(path, {
      method: 'POST',
      headers: { origin },
      body: new URLSearchParams(body),
    })
  )

async function sessionCookie() {
  const response = (await signIn({ email, password })) as Response
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
}

const guard = requireUser({ publicPaths: ['/login'], loginPath: '/login' })

async function visit(path: string, cookie = '') {
  const visitArgs = args(path, { headers: { cookie } })
  const next = vi.fn(async () => new Response('page'))
  const response = await (guard as MiddlewareFunction<Response>)(
    visitArgs,
    next
  )
  return { response, next, user: visitArgs.context.get(userContext) }
}

describe('requireUser', () => {
  test('sends a visitor without a session to sign in', async () => {
    await expect(visit('/chat/lisbon?q=1')).rejects.toSatisfy(
      (response: Response) =>
        response.headers.get('location') ===
        '/login?redirectTo=%2Fchat%2Flisbon%3Fq%3D1'
    )
  })

  test('rejects a cookie that was not issued here', async () => {
    await expect(
      visit('/chat', 'better-auth.session_token=forged.signature')
    ).rejects.toBeInstanceOf(Response)
  })

  test('lets a public path through without a user', async () => {
    const { next, user } = await visit('/login')

    expect(next).toHaveBeenCalled()
    expect(user).toBeNull()
  })

  test('lets a signed-in user through and says who it is', async () => {
    const { next, user } = await visit('/chat', await sessionCookie())

    expect(next).toHaveBeenCalled()
    expect(user).toMatchObject({ email, name: 'Ada' })
  })
})

describe('login', () => {
  test('sets an HttpOnly cookie and returns to the requested page', async () => {
    const response = (await signIn(
      { email, password },
      '/login?redirectTo=%2Ftranslate'
    )) as Response

    expect(response.headers.get('location')).toBe('/translate')
    expect(response.headers.getSetCookie().join()).toContain('HttpOnly')
  })

  test('gives the same answer for a wrong password and an unknown user', async () => {
    const wrong = await signIn({ email, password: 'wrong password' })
    const unknown = await signIn({ email: 'no@example.com', password })

    for (const result of [wrong, unknown]) {
      expect(result).toMatchObject({
        data: { error: 'Wrong email or password.' },
        init: { status: 401 },
      })
    }
  })

  test('skips the form for someone already signed in', async () => {
    const cookie = await sessionCookie()

    await expect(
      loader(args('/login', { headers: { cookie } }))
    ).rejects.toBeInstanceOf(Response)
    await expect(loader(args('/login'))).resolves.toBeNull()
  })

  test('does not let visitors register', async () => {
    await expect(
      createAuth().api.signUpEmail({
        body: { email: 'eve@example.com', password, name: 'Eve' },
      })
    ).rejects.toThrow()
  })
})

test('signing out ends the session', async () => {
  const cookie = await sessionCookie()

  await logout(args('/logout', { method: 'POST', headers: { cookie, origin } }))

  await expect(visit('/chat', cookie)).rejects.toBeInstanceOf(Response)
})

describe('redirectTarget', () => {
  test.each([
    [null, '/'],
    ['/chat/lisbon?q=1', '/chat/lisbon?q=1'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
    ['/.//evil.example', '/evil.example'],
    ['javascript:alert(1)', '/'],
  ])('turns %s into %s', (value, expected) => {
    expect(redirectTarget(value)).toBe(expected)
  })
})
