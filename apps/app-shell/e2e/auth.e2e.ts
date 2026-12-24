import { randomInt } from 'node:crypto'
import { expect, type Page, test } from '@playwright/test'
import { user } from './user'

test.use({ storageState: { cookies: [], origins: [] } })

// Sign-in is limited per address, so each test gets an address of its own.
const address = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`
test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': address() })
})

async function fillSignIn(page: Page, password: string) {
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

for (const path of [
  '/',
  '/chat/lisbon',
  '/translate',
  '/settings',
  '/video-editor',
]) {
  test(`${path} and its data need a session`, async ({ request }) => {
    for (const url of [path, path === '/' ? '/_.data' : `${path}.data`]) {
      const response = await request.get(url, { maxRedirects: 0 })
      const body = await response.text()

      expect(response.status(), url).not.toBe(200)
      expect(response.headers().location ?? body).toContain('/login')
      expect(body).not.toContain('tram 28')
    }
  })
}

test('a form cannot be posted without a session', async ({ request }) => {
  const response = await request.post('/chat/lisbon', {
    form: { text: 'hello' },
    maxRedirects: 0,
  })

  expect(response.status()).toBe(302)
  expect(response.headers().location).toContain('/login')
})

test('the health check needs no session', async ({ request }) => {
  expect((await request.get('/healthz')).status()).toBe(200)
})

test('signing in opens the requested page, signing out closes it', async ({
  page,
}) => {
  await page.goto('/chat/lisbon')
  await expect(page).toHaveURL(/\/login\?redirectTo=%2Fchat%2Flisbon$/)

  await fillSignIn(page, 'not the password')
  await expect(page.getByRole('alert')).toHaveText('Wrong email or password.')

  await fillSignIn(page, user.password)
  await expect(page).toHaveURL(/\/chat\/lisbon$/)

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login\?/)
  await page.goto('/chat/lisbon')
  await expect(page).toHaveURL(/\/login\?/)
})

test('repeated attempts are refused', async ({ page }) => {
  await page.goto('/login')
  for (let attempt = 0; attempt < 4; attempt++) {
    const answered = page.waitForResponse(
      (response) => response.request().method() === 'POST'
    )
    await fillSignIn(page, 'not the password')
    await answered
  }

  await expect(page.getByRole('alert')).toHaveText(
    'Too many attempts. Try again shortly.'
  )
})
