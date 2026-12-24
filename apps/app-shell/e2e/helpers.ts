import { type AddressInfo, createServer } from 'node:net'
import type { Page } from '@playwright/test'

/** Collects what a user would see as broken: errors and warnings in the console. */
export function trackConsoleProblems(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      problems.push(`${message.type()}: ${message.text()}`)
    }
  })
  return problems
}

/**
 * Counts full document loads. Client-side navigation fetches data instead, so
 * this stays at 1 after the first page.
 */
export function trackDocumentLoads(page: Page) {
  const loads: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'document') loads.push(request.url())
  })
  return loads
}

/** Records the requests React Router makes for route data during navigation. */
export function trackDataRequests(page: Page) {
  const requests: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('.data')) {
      requests.push(request.url())
    }
  })
  return requests
}

/** A port nothing is listening on, for tests that start a server of their own. */
export async function freePort(): Promise<number> {
  const server = createServer()
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  await new Promise((resolve) => server.close(resolve))
  return port
}
