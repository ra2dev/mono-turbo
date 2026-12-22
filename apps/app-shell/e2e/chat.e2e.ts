import { expect, test } from '@playwright/test'
import {
  trackConsoleProblems,
  trackDataRequests,
  trackDocumentLoads,
} from './helpers'

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false })

  test('the server renders a styled conversation', async ({ page }) => {
    await page.goto('/chat/lisbon')

    await expect(
      page.getByRole('heading', { name: 'A weekend in Lisbon' })
    ).toBeVisible()
    await expect(page.getByText('Start with Alfama')).toBeVisible()
    // `display: flex` comes from the module's stylesheet, so this fails if the
    // `<link>` is missing from the server HTML.
    await expect(
      page.getByRole('navigation', { name: 'Conversations' }).locator('ul')
    ).toHaveCSS('display', 'flex')
  })

  test('sending a message is a plain form post', async ({ page }, testInfo) => {
    const text = `No script ${testInfo.project.name}`
    await page.goto('/chat/welcome')
    await page.getByLabel('Message').fill(text)
    await page.getByRole('button', { name: 'Send' }).click()

    await expect(page).toHaveURL(/\/chat\/welcome$/)
    await expect(
      page.getByText(`You said "${text}". This is a mocked reply.`)
    ).toBeVisible()
  })
})

test('hydrates without console errors or warnings', async ({ page }) => {
  const problems = trackConsoleProblems(page)

  await page.goto('/chat/lisbon')
  await page.getByRole('button', { name: 'Send' }).waitFor()
  await page.goto('/')
  await page.getByRole('button', { name: /Counter/ }).click()
  await expect(page.getByRole('button', { name: 'Counter: 1' })).toBeVisible()

  expect(problems).toEqual([])
})

test('in-app navigation fetches data without a page load', async ({ page }) => {
  const problems = trackConsoleProblems(page)
  const documents = trackDocumentLoads(page)
  const dataRequests = trackDataRequests(page)

  await page.goto('/')
  await page.evaluate(() => {
    ;(window as unknown as { survivor: string }).survivor = 'same page'
  })

  await page.getByRole('link', { name: 'Chat', exact: true }).click()
  await page.getByRole('link', { name: 'Pasta for four' }).click()
  await expect(page.getByText('320 grams')).toBeVisible()
  await expect(page).toHaveURL(/\/chat\/pasta$/)

  expect(documents).toHaveLength(1)
  expect(dataRequests.length).toBeGreaterThan(0)
  expect(
    await page.evaluate(
      () => (window as unknown as { survivor: string }).survivor
    )
  ).toBe('same page')
  expect(problems).toEqual([])
})

test('sends a message and shows the mocked reply', async ({
  page,
}, testInfo) => {
  const text = `Hello ${testInfo.project.name}`
  const problems = trackConsoleProblems(page)

  await page.goto('/chat/welcome')
  await page.getByLabel('Message').fill(text)
  await page.getByRole('button', { name: 'Send' }).click()

  await expect(page.getByText(text, { exact: true })).toBeVisible()
  await expect(
    page.getByText(`You said "${text}". This is a mocked reply.`)
  ).toBeVisible()
  await expect(page.getByLabel('Message')).toHaveValue('')
  expect(problems).toEqual([])
})

test('a blank message is refused with a message', async ({ page }) => {
  await page.goto('/chat/welcome')
  await page.getByLabel('Message').fill('   ')
  await page.getByRole('button', { name: 'Send' }).click()

  await expect(page.getByText('Write a message first.')).toBeVisible()
})

test.describe('not found', () => {
  test('an unknown conversation is a 404 rendered by the chat module', async ({
    page,
  }) => {
    const response = await page.goto('/chat/nope')

    expect(response?.status()).toBe(404)
    await expect(page.getByText('Conversation not found.')).toBeVisible()
    // The module's own boundary keeps the conversation list around.
    await expect(
      page.getByRole('link', { name: 'Pasta for four' })
    ).toBeVisible()
  })

  test('an unknown URL is a 404 rendered by the shell', async ({ page }) => {
    const response = await page.goto('/nowhere')

    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole('heading', { name: 'Page not found' })
    ).toBeVisible()
  })

  test('the data request for an unknown conversation is a 404 too', async ({
    request,
  }) => {
    const response = await request.get('/chat/nope.data')

    expect(response.status()).toBe(404)
  })
})
