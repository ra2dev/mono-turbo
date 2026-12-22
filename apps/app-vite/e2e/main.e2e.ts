import { expect, test } from '@playwright/test'

const basePath = '/'

test.beforeEach(async ({ page }) => {
  await page.goto(basePath)
})

test('renders the app', async ({ page }) => {
  await expect(page.getByTestId('greeting')).toHaveText('Hello World')
})

test('renders a styled @repo/ui Button', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Reset' })
  await expect(button).toBeVisible()

  // Proves the library's CSS modules survived a real production-shaped build,
  // not just that the element exists.
  await expect(button).toHaveCSS('background-color', 'rgb(0, 128, 0)')
})

test('the shared Input drives the greeting', async ({ page }) => {
  await page.getByLabel('Your name').fill('Ada')
  await expect(page.getByTestId('greeting')).toHaveText('Hello Ada')

  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.getByTestId('greeting')).toHaveText('Hello World')
})

test('renders the shared video editor feature', async ({ page }) => {
  await expect(page.getByLabel('Video file')).toBeVisible()
})
