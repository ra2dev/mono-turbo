import { expect, test } from '@playwright/test'

test('the shell renders the home page', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Host home' })).toBeVisible()
})

// The static host answers every path with index.html, so a deep link has to
// work without a server.
test('a deep link loads the chat module data in the browser', async ({
  page,
}) => {
  await page.goto('/chat/lisbon')
  await expect(page.getByText('Start with Alfama')).toBeVisible()
  await page.goto('/chat/nope')
  await expect(page.getByText('Conversation not found.')).toBeVisible()
})

test('navigating between the shell and the module works', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      errors.push(message.text())
    }
  })

  await page.goto('/')
  await page.getByRole('link', { name: 'Chat', exact: true }).click()
  await page.getByRole('link', { name: 'Pasta for four' }).click()
  await expect(page.getByText('320 grams')).toBeVisible()

  await page.getByLabel('Message').fill('Hello there')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(
    page.getByText('You said "Hello there". This is a mocked reply.')
  ).toBeVisible()
  expect(errors).toEqual([])
})
