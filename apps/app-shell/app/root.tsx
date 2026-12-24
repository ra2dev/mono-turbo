import {
  Form,
  isRouteErrorResponse,
  Links,
  type LoaderFunctionArgs,
  Meta,
  type MiddlewareFunction,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteError,
  useRouteLoaderData,
} from 'react-router'
import { type RootLoaderData, usePreferences } from './entities/preferences'
import { readPreferences } from './entities/preferences/index.server'
import { requireUser, userContext } from './entities/user/index.server'
import { useMessages } from './messages'
import { mountPoints, navigation } from './navigation'
import { env } from './shared/env.server'
import './root.css'

const loginPath = `/${mountPoints.login}`

// Everything needs a signed-in user unless it is listed here, so a new page is
// protected without doing anything.
const publicPaths = [loginPath, '/healthz']

export const middleware: MiddlewareFunction<Response>[] = [
  requireUser({ publicPaths, loginPath }),
]

// Read on the server for every request, so the first render already has the
// right `<html lang data-theme>`.
export async function loader({ request, context }: LoaderFunctionArgs) {
  return {
    preferences: await readPreferences(request),
    user: context.get(userContext),
    sentry: env.sentry,
  } satisfies RootLoaderData & { user: unknown; sentry: unknown }
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, language } = usePreferences()
  const messages = useMessages()
  // Undefined when the root loader did not run, as on an unknown URL.
  const data = useRouteLoaderData<typeof loader>('root')
  const user = data?.user

  return (
    <html data-theme={theme} lang={language}>
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        {data?.sentry ? (
          <meta content={JSON.stringify(data.sentry)} name="sentry" />
        ) : null}
        <Meta />
        <Links />
      </head>
      <body>
        {user ? (
          <>
            <nav aria-label="Main">
              <NavLink end to="/">
                {messages.home}
              </NavLink>{' '}
              {navigation.map(({ to, label }) => (
                <NavLink key={to} to={to}>
                  {label}
                </NavLink>
              ))}
            </nav>
            <Form action={`/${mountPoints.logout}`} method="post">
              <button type="submit">{messages.signOut}</button>
            </Form>
          </>
        ) : null}
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function Root() {
  return <Outlet />
}

// Catches whatever a route does not handle itself, including URLs no route
// matches. The status is the one React Router puts on the response.
export function ErrorBoundary() {
  const error = useRouteError()
  const messages = useMessages()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <main>
      <h1>{notFound ? messages.notFoundTitle : messages.errorTitle}</h1>
      <p>{notFound ? messages.notFoundBody : messages.errorBody}</p>
    </main>
  )
}
