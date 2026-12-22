import {
  isRouteErrorResponse,
  Links,
  type LoaderFunctionArgs,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteError,
} from 'react-router'
import { type RootLoaderData, usePreferences } from './entities/preferences'
import { readPreferences } from './entities/preferences/index.server'
import { useMessages } from './messages'
import { navigation } from './navigation'
import './root.css'

// Read on the server for every request, so the first render already has the
// right `<html lang data-theme>`.
export async function loader({
  request,
}: LoaderFunctionArgs): Promise<RootLoaderData> {
  return { preferences: await readPreferences(request) }
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, language } = usePreferences()
  const messages = useMessages()

  return (
    <html data-theme={theme} lang={language}>
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <Meta />
        <Links />
      </head>
      <body>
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
