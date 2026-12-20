import { expect, test, waitForChatHydration } from './fixtures'
import { type HostProcess, startHost } from './support/host-process'

let host: HostProcess | undefined

test.afterEach(async ({ remote }) => {
  await host?.stop()
  host = undefined
  remote.delayMs = 0
  await remote.start()
})

async function timed(url: string) {
  const started = Date.now()
  const response = await fetch(url)
  return {
    status: response.status,
    html: await response.text(),
    ms: Date.now() - started,
  }
}

// Check 7: with the remote down or slow, the host still serves its own pages
// and /chat shows a fallback.
test.describe('remote down at host start', () => {
  test('host pages work and /chat falls back', async ({ page, remote }) => {
    await remote.stop()
    host = await startHost(4185)

    const home = await timed(host.url)
    expect(home.status).toBe(200)
    expect(home.html).toContain('Host home')

    const chat = await timed(`${host.url}/chat/lisbon`)
    expect(chat.status).toBe(503)
    expect(chat.html).toContain('Chat is unavailable')
    expect(chat.html).toContain('href="/"') // the host shell is still there

    await page.goto(`${host.url}/chat/lisbon`)
    await expect(page.getByRole('alert')).toContainText('Chat is unavailable')
    await page.getByRole('link', { name: 'Home' }).click()
    await expect(page.getByRole('heading', { name: 'Host home' })).toBeVisible()
  })
})

test.describe('remote slower than the host will wait', () => {
  test('host pages stay fast and /chat falls back', async ({ remote }) => {
    remote.delayMs = 6_000
    host = await startHost(4186)

    const home = await timed(host.url)
    expect(home.status).toBe(200)
    expect(home.ms).toBeLessThan(1_000)

    const chat = await timed(`${host.url}/chat/lisbon`)
    expect(chat.status).toBe(503)
    expect(chat.html).toContain('Chat is unavailable')
    expect(chat.ms).toBeLessThan(4_000)
  })
})

test.describe('remote slow but within the timeout', () => {
  test('/chat still renders', async ({ remote }) => {
    remote.delayMs = 400
    host = await startHost(4187)

    const chat = await timed(`${host.url}/chat/lisbon`)
    expect(chat.status).toBe(200)
    expect(chat.html).toContain('A weekend in Lisbon')
  })
})

test.describe('remote goes down after the host loaded it', () => {
  test('the host keeps serving its last known build', async ({
    page,
    remote,
  }) => {
    host = await startHost(4188, { MF_MANIFEST_MAX_AGE_MS: '500' })
    expect((await timed(`${host.url}/chat/lisbon`)).status).toBe(200)

    await remote.stop()
    await new Promise((resolve) => setTimeout(resolve, 700))

    const home = await timed(host.url)
    expect(home.status).toBe(200)
    const chat = await timed(`${host.url}/chat/lisbon`)
    expect(chat.status).toBe(200)

    // The browser cannot fetch the remote's code, so chat degrades to the
    // fallback after hydration while the shell keeps working.
    await page.goto(`${host.url}/chat/lisbon`)
    await expect(page.getByRole('alert')).toContainText('Chat is unavailable')
    await page.getByRole('link', { name: 'Home' }).click()
    await expect(page.getByRole('heading', { name: 'Host home' })).toBeVisible()
  })
})

test.describe('remote slow after the host loaded it', () => {
  test('the server HTML shows at once and chat hydrates when the code arrives', async ({
    page,
    remote,
  }) => {
    host = await startHost(4189, { MF_MANIFEST_MAX_AGE_MS: '600000' })
    expect((await timed(`${host.url}/chat/lisbon`)).status).toBe(200)

    remote.delayMs = 1_500
    await page.goto(`${host.url}/chat/lisbon`, { waitUntil: 'commit' })
    await expect(
      page.getByRole('heading', { name: 'A weekend in Lisbon' })
    ).toBeVisible({ timeout: 1_000 })

    await waitForChatHydration(page)
    await page.getByLabel('Message').fill('Hello')
    await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByText('Hello', { exact: true })).toBeVisible()
  })
})
