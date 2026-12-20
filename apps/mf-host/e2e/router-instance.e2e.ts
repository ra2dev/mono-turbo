import { expect, test, waitForChatHydration } from './fixtures'

// Check 1: remote <Routes> and <Link> work in SSR and in the browser, which
// needs exactly one react-router instance on each side.
test('remote routes and links render on the server', async ({ request }) => {
  const html = await (await request.get('/chat/lisbon')).text()

  expect(html).toContain('A weekend in Lisbon')
  // NavLink is a react-router component: it only renders inside a router.
  expect(html).toMatch(/<a [^>]*aria-current="page"[^>]*href="\/chat\/lisbon"/)
  expect(html).toContain('href="/chat/pasta"')
})

test('remote links navigate client-side on the shared router', async ({
  page,
  remote,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/chat')
  await waitForChatHydration(page)
  await page.evaluate(() => {
    ;(window as unknown as { marker: number }).marker = 1
  })
  await page.getByRole('link', { name: 'Pasta for four' }).click()

  await expect(
    page.getByRole('heading', { name: 'Pasta for four' })
  ).toBeVisible()
  await expect(page).toHaveURL(/\/chat\/pasta$/)
  // Still the same document: the click did not reload the page.
  expect(
    await page.evaluate(() => (window as unknown as { marker?: number }).marker)
  ).toBe(1)
  // The browser used the host's react-router, not the remote's fallback copy.
  expect(remote.requests.some((url) => url.includes('router__prebuild'))).toBe(
    false
  )
  expect(errors).toEqual([])
})
