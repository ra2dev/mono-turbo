import { randomBytes } from 'node:crypto'
import { PassThrough } from 'node:stream'
import { createReadableStreamFromReadable } from '@react-router/node'
import * as Sentry from '@sentry/react-router'
import { isbot } from 'isbot'
import type { RenderToPipeableStreamOptions } from 'react-dom/server'
import { renderToPipeableStream } from 'react-dom/server'
import type {
  ActionFunctionArgs,
  EntryContext,
  LoaderFunctionArgs,
  RouterContextProvider,
} from 'react-router'
import { isRouteErrorResponse, ServerRouter } from 'react-router'
import {
  buildContentSecurityPolicy,
  setNoCacheHeaders,
  setSecurityHeaders,
} from './security.server'
import { env } from './shared/env.server'

export const streamTimeout = 5_000

async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  _loadContext: RouterContextProvider
) {
  const nonce = randomBytes(16).toString('base64')
  setSecurityHeaders(responseHeaders)
  setNoCacheHeaders(responseHeaders)
  // Not in development, where Vite injects inline scripts of its own.
  if (import.meta.env.PROD) {
    responseHeaders.set(
      'Content-Security-Policy',
      buildContentSecurityPolicy({
        nonce,
        reportUri: env.cspReportUri,
        sentryDsn: env.sentry?.dsn,
      })
    )
  }

  // https://httpwg.org/specs/rfc9110.html#HEAD
  if (request.method.toUpperCase() === 'HEAD') {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    })
  }

  return new Promise<Response>((resolve, reject) => {
    let shellRendered = false
    const userAgent = request.headers.get('user-agent')

    // Crawlers wait for all content: https://react.dev/reference/react-dom/server/renderToPipeableStream#waiting-for-all-content-to-load-for-crawlers-and-static-generation
    const readyOption: keyof RenderToPipeableStreamOptions =
      (userAgent && isbot(userAgent)) || routerContext.isSpaMode
        ? 'onAllReady'
        : 'onShellReady'

    // Abort the rendering stream after the `streamTimeout` so it has time to
    // flush down the rejected boundaries.
    let timeoutId: ReturnType<typeof setTimeout> | undefined = setTimeout(
      () => abort(),
      streamTimeout + 1000
    )

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} nonce={nonce} url={request.url} />,
      {
        nonce,
        [readyOption]() {
          shellRendered = true
          const body = new PassThrough({
            final(callback) {
              // Clear the timeout to prevent retaining the closure and memory leak
              clearTimeout(timeoutId)
              timeoutId = undefined
              callback()
            },
          })
          const stream = createReadableStreamFromReadable(body)

          responseHeaders.set('Content-Type', 'text/html')

          // Lets the browser continue the server's trace.
          pipe(env.sentry ? Sentry.getMetaTagTransformer(body) : body)

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            })
          )
        },
        onShellError(error: unknown) {
          reject(error)
        },
        onError(error: unknown) {
          responseStatusCode = 500
          // Log streaming rendering errors from inside the shell. Errors from
          // the initial shell reject and get logged in handleError.
          if (shellRendered) {
            console.error(error)
            Sentry.captureException(error)
          }
        },
      }
    )
  })
}

export default Sentry.wrapSentryHandleRequest(handleRequest)

// Spans for middleware, loaders and actions. Errors are `handleError`'s job.
export const instrumentations = [
  Sentry.createSentryServerInstrumentation({ captureErrors: false }),
]

// Route data is fetched by the browser during navigation. It varies with the
// cookie like the HTML does, and needs the same protective headers.
export function handleDataRequest(response: Response) {
  setSecurityHeaders(response.headers)
  setNoCacheHeaders(response.headers)
  return response
}

// A 404 or a rejected form is the visitor's mistake, not the server's, so it
// does not belong in the error log. A cancelled request is not an error.
export function handleError(
  error: unknown,
  { request }: LoaderFunctionArgs | ActionFunctionArgs
) {
  if (request.signal.aborted) return
  if (isRouteErrorResponse(error) && error.status < 500) return
  console.error(error)
  Sentry.captureException(error)
}
