import {
  isRouteErrorResponse,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteError,
} from 'react-router'
import { useMessages } from './messages'
import { usePreferences } from './preferences'
import './shell.css'

export type NavigationItem = { to: string; label: string }

// The document and navigation. The app re-exports these from its `root.tsx`,
// because React Router finds them there.
export function Layout({
  children,
  navigation,
}: {
  children: React.ReactNode
  navigation: NavigationItem[]
}) {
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

export function Root() {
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
