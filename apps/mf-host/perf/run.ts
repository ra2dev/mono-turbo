// Federated vs not: the same /chat/lisbon page, once with chat loaded as a
// remote through Module Federation and once with chat imported as source.
//
//   pnpm --filter @repo/mf-host build && pnpm --filter @repo/mf-chat build
//   pnpm --filter @repo/mf-host perf
//
// The baseline is built from a copy of this app whose chat route imports the
// chat package directly (`.perf-baseline`, git-ignored, removed afterwards).
import { execFileSync, spawn } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium, devices } from '@playwright/test'
import { RemoteServer } from '../e2e/support/remote-server.ts'

const hostRoot = path.resolve(import.meta.dirname, '..')
const baselineRoot = path.join(hostRoot, '.perf-baseline')
const chatDist = path.resolve(hostRoot, '../mf-chat/dist')
const PAGE = '/chat/lisbon'
const BROWSER_RUNS = Number(process.env.PERF_RUNS ?? 9)
const WARM_REQUESTS = 60
const COLD_STARTS = 5

// Lighthouse's mobile profile: 4x CPU slowdown, 1.6 Mbps down, 150 ms RTT.
const NETWORK = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
}
const CPU_SLOWDOWN = 4

function buildBaseline() {
  rmSync(baselineRoot, { recursive: true, force: true })
  mkdirSync(baselineRoot)
  for (const file of [
    'app',
    'react-router.config.ts',
    'vite.config.ts',
    'tsconfig.json',
  ]) {
    cpSync(path.join(hostRoot, file), path.join(baselineRoot, file), {
      recursive: true,
    })
  }
  rmSync(path.join(baselineRoot, 'app/mf'), { recursive: true })
  writeFileSync(
    path.join(baselineRoot, 'app/routes/chat.tsx'),
    `import ChatApp from '../../../../mf-chat/src/App'
import chatLoader from '../../../../mf-chat/src/loader'
import type { Route } from './+types/chat'

export async function loader({ request, params }: Route.LoaderArgs) {
  return { data: await chatLoader({ request, params }) }
}

export default function Chat({ loaderData }: Route.ComponentProps) {
  return <ChatApp basePath="/chat" data={loaderData.data} />
}
`
  )
  // Inside the copy, which finds its packages in this app's node_modules.
  execFileSync(
    path.join(hostRoot, 'node_modules/.bin/react-router'),
    ['build'],
    {
      cwd: baselineRoot,
      stdio: 'ignore',
    }
  )
}

type Server = { url: string; stop: () => Promise<void> }

async function startServer(root: string, port: number): Promise<Server> {
  const child = spawn(
    path.join(hostRoot, 'node_modules/.bin/react-router-serve'),
    ['./build/server/index.js'],
    { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' }
  )
  const url = `http://localhost:${port}`
  for (let attempt = 0; attempt < 200; attempt++) {
    try {
      await fetch(`${url}/`)
      break
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }
  return {
    url,
    stop: () =>
      new Promise((resolve) => {
        child.once('exit', () => resolve())
        child.kill()
      }),
  }
}

async function timeRequest(url: string) {
  const started = performance.now()
  const response = await fetch(url)
  const firstByte = performance.now() - started
  await response.text()
  return { firstByte, total: performance.now() - started }
}

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0
const percentile95 = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1] ?? 0

async function serverTimings(root: string, port: number) {
  const cold: number[] = []
  for (let index = 0; index < COLD_STARTS; index++) {
    const server = await startServer(root, port)
    cold.push((await timeRequest(`${server.url}${PAGE}`)).total)
    await server.stop()
  }
  const server = await startServer(root, port)
  await timeRequest(`${server.url}${PAGE}`)
  const warm: number[] = []
  for (let index = 0; index < WARM_REQUESTS; index++) {
    warm.push((await timeRequest(`${server.url}${PAGE}`)).total)
  }
  await server.stop()
  return {
    coldMedianMs: median(cold),
    coldMaxMs: Math.max(...cold),
    warmMedianMs: median(warm),
    warmP95Ms: percentile95(warm),
  }
}

const log = (message: string) => console.error(`[perf] ${message}`)

async function browserRun(baseUrl: string) {
  const browser = await chromium.launch()
  const context = await browser.newContext({ ...devices['Pixel 5'] })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', NETWORK)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN })

  let jsBytes = 0
  let jsGzipBytes = 0
  let jsRequests = 0
  const files: { url: string; kiB: number }[] = []
  page.on('response', async (response) => {
    if (!/\.m?js(\?|$)/.test(response.url())) return
    const body = await response.body().catch(() => undefined)
    if (!body) return
    jsRequests += 1
    files.push({
      url: response
        .url()
        .replace(baseUrl, '')
        .replace('http://localhost:4174', 'remote:'),
      kiB: Math.round((body.length / 1024) * 10) / 10,
    })
    jsBytes += body.length
    jsGzipBytes += gzipSync(body).length
  })

  await page.addInitScript(() => {
    const w = window as unknown as { __lcp: number; __inp: number }
    w.__lcp = 0
    w.__inp = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) w.__lcp = entry.startTime
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceEventTiming[]) {
        if (entry.interactionId) w.__inp = Math.max(w.__inp, entry.duration)
      }
    }).observe({
      type: 'event',
      durationThreshold: 16,
      buffered: true,
    } as never)
  })

  page.setDefaultTimeout(60_000)
  log(`goto ${baseUrl}${PAGE}`)
  await page.goto(`${baseUrl}${PAGE}`, { waitUntil: 'load' })
  log('loaded; waiting for hydration')
  await page.waitForFunction(() => {
    const link = document.querySelector('nav[aria-label="Conversations"] a')
    return (
      link !== null &&
      Object.keys(link).some((key) => key.startsWith('__reactProps'))
    )
  })
  const hydratedAt = await page.evaluate(() => performance.now())
  log(`hydrated at ${Math.round(hydratedAt)} ms`)

  await page.getByLabel('Message').fill('How are you?')
  await page.getByRole('button', { name: 'Send' }).click()
  await page.getByText('mocked reply').waitFor()
  await page.getByRole('link', { name: 'Pasta for four' }).click()
  await page.getByText('320 grams').waitFor()
  await page.waitForTimeout(500)

  const { lcp, inp } = await page.evaluate(() => {
    const w = window as unknown as { __lcp: number; __inp: number }
    return { lcp: w.__lcp, inp: w.__inp }
  })
  await browser.close()
  return { lcp, inp, hydratedAt, jsBytes, jsGzipBytes, jsRequests, files }
}

async function browserTimings(baseUrl: string) {
  const runs = []
  for (let index = 0; index < BROWSER_RUNS; index++) {
    runs.push(await browserRun(baseUrl))
    log(`run ${index + 1}/${BROWSER_RUNS} done`)
  }
  const pick = (key: keyof (typeof runs)[number]) => runs.map((run) => run[key])
  return {
    lcpMedianMs: median(pick('lcp')),
    lcpMinMs: Math.min(...pick('lcp')),
    lcpMaxMs: Math.max(...pick('lcp')),
    inpMedianMs: median(pick('inp')),
    hydratedMedianMs: median(pick('hydratedAt')),
    jsKiB: median(pick('jsBytes')) / 1024,
    jsGzipKiB: median(pick('jsGzipBytes')) / 1024,
    jsRequests: median(pick('jsRequests')),
    files: runs[0]?.files,
  }
}

buildBaseline()
const remote = new RemoteServer(chatDist, 4174)
await remote.start()
const variants = [
  { name: 'federated', root: hostRoot, port: 4181 },
  { name: 'baseline', root: baselineRoot, port: 4182 },
]
const results: Record<string, unknown> = {}
try {
  for (const { name, root, port } of variants) {
    const server = await startServer(root, port)
    const browser = await browserTimings(server.url)
    await server.stop()
    results[name] = { server: await serverTimings(root, port), browser }
  }
} finally {
  await remote.stop()
  rmSync(baselineRoot, { recursive: true, force: true })
}
console.log(JSON.stringify(results, null, 2))
