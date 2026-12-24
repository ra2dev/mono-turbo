import { expect, test } from '@playwright/test'

// Budgets for a page served from this machine, so they catch regressions in
// what the app ships and does, not network luck. Measured when they were set:
// about 162 kB of script (gzip, as sent) on every route, 55 kB of it Sentry's,
// LCP 60-130 ms and INP 24 ms. The limits leave room for a slower CI machine,
// not for a new dependency.
const budget = {
  lcpMs: 1500,
  inpMs: 200,
  scriptKilobytes: 175,
}

const routes = [
  { path: '/', ready: 'Counter: 0' },
  { path: '/chat/lisbon', ready: 'Start with Alfama' },
  { path: '/translate', ready: 'Translate' },
  { path: '/settings', ready: 'Save' },
  { path: '/video-editor', ready: 'Video file' },
]

for (const { path, ready } of routes) {
  test(`${path} stays within its budget`, async ({ page }, testInfo) => {
    const scripts: Promise<number>[] = []
    page.on('response', (response) => {
      if (response.request().resourceType() === 'script') {
        scripts.push(
          response
            .request()
            .sizes()
            .then(({ responseBodySize }) => responseBodySize)
        )
      }
    })

    await page.goto(path)
    await page.getByText(ready).first().waitFor()
    await page.waitForLoadState('networkidle')

    const lcp = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries()
            resolve(entries[entries.length - 1]?.startTime ?? 0)
          }).observe({ type: 'largest-contentful-paint', buffered: true })
        })
    )
    const scriptKilobytes =
      (await Promise.all(scripts)).reduce((sum, bytes) => sum + bytes, 0) / 1024

    await testInfo.attach('metrics', {
      body: JSON.stringify({ path, lcp, scriptKilobytes }, null, 2),
      contentType: 'application/json',
    })
    console.log(
      `${path}: LCP ${lcp.toFixed(0)} ms, ${scriptKilobytes.toFixed(1)} kB of script (gzip)`
    )

    expect(lcp).toBeLessThan(budget.lcpMs)
    expect(scriptKilobytes).toBeLessThan(budget.scriptKilobytes)
  })
}

test('interactions respond within the INP budget', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Counter/ }).waitFor()
  await page.evaluate(() => {
    const durations: number[] = []
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const { interactionId, duration } = entry as PerformanceEventTiming
        if (interactionId) durations.push(duration)
      }
    })
    // Entries under 16 ms are not reported, which is well inside the budget.
    // `durationThreshold` is missing from the DOM typings.
    const options: PerformanceObserverInit & { durationThreshold: number } = {
      type: 'event',
      durationThreshold: 16,
      buffered: true,
    }
    observer.observe(options)
    ;(window as unknown as { inp: () => number }).inp = () => {
      for (const entry of observer.takeRecords()) {
        const { interactionId, duration } = entry as PerformanceEventTiming
        if (interactionId) durations.push(duration)
      }
      return Math.max(0, ...durations)
    }
  })

  for (let click = 0; click < 5; click += 1) {
    await page.getByRole('button', { name: /Counter/ }).click()
  }
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByLabel('Dark').check()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  // Let the browser report the last frames.
  const inp = await page.evaluate(
    () =>
      new Promise<number>((resolve) =>
        requestAnimationFrame(() =>
          setTimeout(
            () => resolve((window as unknown as { inp: () => number }).inp()),
            0
          )
        )
      )
  )
  await testInfo.attach('metrics', {
    body: JSON.stringify({ inp }, null, 2),
    contentType: 'application/json',
  })
  console.log(`INP ${inp.toFixed(0)} ms`)

  expect(inp).toBeLessThan(budget.inpMs)
})
