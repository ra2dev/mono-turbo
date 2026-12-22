import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { freePort } from './helpers'

const appDirectory = fileURLToPath(new URL('..', import.meta.url))
// `react-router-serve`, run directly: the Node process is the one that gets
// the signal, with no package manager in between.
const serve = fileURLToPath(
  new URL('../node_modules/@react-router/serve/bin.cjs', import.meta.url)
)

function startServer(env: Record<string, string>) {
  return spawn(process.execPath, [serve, './build/server/index.js'], {
    cwd: appDirectory,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

async function waitUntilHealthy(port: number, server: ChildProcess) {
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error('the server exited early')
    try {
      if ((await fetch(`http://localhost:${port}/healthz`)).ok) return
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('the server did not become healthy')
}

test.describe('documents', () => {
  test('carry security headers and a policy that names this response', async ({
    request,
  }) => {
    const response = await request.get('/chat/lisbon')
    const policy = response.headers()['content-security-policy'] ?? ''
    const html = await response.text()
    const nonce = /'nonce-([^']+)'/.exec(policy)?.[1]

    expect(nonce).toBeTruthy()
    expect(html).toContain(`nonce="${nonce}"`)
    expect(policy).toContain("script-src 'self'")
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).not.toContain('unsafe-inline')
    expect(response.headers()['x-content-type-options']).toBe('nosniff')
    expect(response.headers()['referrer-policy']).toBe(
      'strict-origin-when-cross-origin'
    )
    expect(response.headers()['x-powered-by']).toBeUndefined()
  })

  test('get a new nonce for every response', async ({ request }) => {
    const nonceOf = async () =>
      /'nonce-([^']+)'/.exec(
        (await request.get('/')).headers()['content-security-policy'] ?? ''
      )?.[1]

    expect(await nonceOf()).not.toBe(await nonceOf())
  })

  test('are not cached, because they depend on the cookie', async ({
    request,
  }) => {
    const response = await request.get('/')

    expect(response.headers()['cache-control']).toBe('private, no-cache')
    expect(response.headers().vary).toContain('Cookie')
  })

  test('are never blocked by their own policy', async ({ page }) => {
    const violations: string[] = []
    await page.exposeFunction('reportViolation', (text: string) =>
      violations.push(text)
    )
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) =>
        (
          window as unknown as { reportViolation: (text: string) => void }
        ).reportViolation(`${event.violatedDirective}: ${event.blockedURI}`)
      )
    })

    await page.goto('/')
    for (const name of ['Chat', 'Translate', 'Video editor', 'Settings']) {
      await page.getByRole('link', { name, exact: true }).click()
      await page.waitForLoadState('networkidle')
    }
    await page.goto('/video-editor')
    await page
      .getByLabel('Video file')
      .setInputFiles(
        fileURLToPath(new URL('./fixtures/sample.webm', import.meta.url))
      )
    await expect(page.locator('video')).toHaveAttribute('src', /^blob:/)
    await expect(page.getByText('End: 0:03.0')).toBeVisible()

    expect(violations).toEqual([])
  })
})

test.describe('caching', () => {
  test('hashed assets are cached for a year, and never revalidated', async ({
    request,
  }) => {
    const html = await (await request.get('/')).text()
    const asset = /href="(\/assets\/[^"]+\.js)"/.exec(html)?.[1]
    expect(asset).toBeTruthy()

    const response = await request.get(asset ?? '')

    expect(response.headers()['cache-control']).toContain('max-age=31536000')
    expect(response.headers()['cache-control']).toContain('immutable')
  })

  test('route data is not cached either', async ({ request }) => {
    const response = await request.get('/chat/lisbon.data')

    expect(response.headers()['cache-control']).toBe('private, no-cache')
    expect(response.headers()['x-content-type-options']).toBe('nosniff')
  })
})

test('the health check answers without being cached', async ({ request }) => {
  const response = await request.get('/healthz')

  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ status: 'ok' })
  expect(response.headers()['cache-control']).toBe('no-store')
})

test.describe('the server process', () => {
  test('refuses to start with an invalid configuration', () => {
    const result = spawnSync(
      process.execPath,
      [serve, './build/server/index.js'],
      {
        cwd: appDirectory,
        env: { ...process.env, PORT: 'abc', CSP_REPORT_URI: 'nope' },
        encoding: 'utf8',
        timeout: 30_000,
      }
    )

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('Invalid server configuration')
    expect(result.stderr).toContain('PORT must be an integer from 1 to 65535')
    expect(result.stderr).toContain('CSP_REPORT_URI must be an http(s) URL')
  })

  test('refuses to start in production without a port', () => {
    const { PORT: _port, ...env } = process.env
    const result = spawnSync(
      process.execPath,
      [serve, './build/server/index.js'],
      {
        cwd: appDirectory,
        env,
        encoding: 'utf8',
        timeout: 30_000,
      }
    )

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('PORT is required in production')
  })

  test('stops cleanly on SIGTERM, even with a connection still open', async () => {
    const port = await freePort()
    const server = startServer({ PORT: String(port) })
    try {
      await waitUntilHealthy(port, server)
      // `fetch` keeps its connection open for the next request.
      await fetch(`http://localhost:${port}/`)

      server.kill('SIGTERM')
      const [code, signal] = await Promise.race([
        once(server, 'exit'),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error('still running after SIGTERM')),
            10_000
          )
        ),
      ])

      expect({ code, signal }).toEqual({ code: 0, signal: null })
      await expect(fetch(`http://localhost:${port}/healthz`)).rejects.toThrow()
    } finally {
      server.kill('SIGKILL')
    }
  })
})
