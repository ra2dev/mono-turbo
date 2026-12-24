import * as Sentry from '@sentry/react-router'
import { type ClientOnErrorFunction, isRouteErrorResponse } from 'react-router'

/** For `HydratedRouter`: what an error boundary catches never gets to `window`. */
export const onError: ClientOnErrorFunction = (error, info) => {
  // A 4xx is the visitor's mistake. A server error arrives here without its
  // details, and the server has already reported it.
  if (isRouteErrorResponse(error) && error.status < 500) return
  if (error instanceof Error && error.message === 'Unexpected Server Error') {
    return
  }
  console.error(error)
  Sentry.sentryOnError(error, info)
}
