import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { freePort } from './helpers'
import { user } from './user'

const appDirectory = fileURLToPath(new URL('..', import.meta.url))
const serve = fileURLToPath(
  new URL('../node_modules/@react-router/serve/bin.cjs', import.meta.url)
)

/** Stands in for Sentry: keeps everything the two SDKs send. */
async function startIngest() {
  const received: string[] = []
  const server = createServer((request, response) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer) => chunks.push(chunk))
    request.on('end', () => {
      const body = Buffer.concat(chunks)
      const gzipped = request.headers['content-encoding'] === 'gzip'
      received.push((gzipped ? gunzipSync(body) : body).toString())
      response.setHeader('Access-Control-Allow-Origin', '*')
      response.setHeader('Access-Control-Allow-Headers', '*')
      response.end('{}')
    })
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  return { server, received, dsn: `http://public@localhost:${port}/1` }
}

test.use({ storageState: { cookies: [], origins: [] } })

test('the server and the browser report errors and traces', async ({
  page,
}) => {
  const ingest = await startIngest()
  const port = await freePort()
  const origin = `http://localhost:${port}`
  const server = spawn(
    process.execPath,
    ['--import', './instrument.server.mjs', serve, './build/server/index.js'],
    {
      cwd: appDirectory,
      env: {
        ...process.env,
        PORT: String(port),
        BETTER_AUTH_URL: origin,
        SENTRY_DSN: ingest.dsn,
        SENTRY_TRACES_SAMPLE_RATE: '1',
      },
      stdio: 'ignore',
    }
  )
  const sent = () => ingest.received.join('\n')

  try {
    await expect(async () => {
      expect((await fetch(`${origin}/healthz`)).ok).toBe(true)
    }).toPass()

    await page.goto(`${origin}/login`)
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill(user.password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.getByRole('navigation').waitFor()

    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('thrown in the browser')
      })
    })
    await expect.poll(sent).toContain('thrown in the browser')

    // Not a form, so the login action throws while reading it.
    await page.request.post(`${origin}/login`, {
      headers: { 'Content-Type': 'text/plain' },
      data: 'not a form',
    })
    await expect.poll(sent).toContain('TypeError')

    // Database spans show that the server SDK instrumented `pg`.
    await expect.poll(sent, { timeout: 15_000 }).toContain('postgres')
    await expect.poll(sent, { timeout: 15_000 }).toContain('pageload')

    expect(sent()).not.toContain(user.password)
    expect(sent()).not.toContain('better-auth.session_token=')
  } finally {
    server.kill('SIGTERM')
    await once(server, 'exit')
    ingest.server.close()
  }
})
