import { expect, test } from '@playwright/test'
import { trackConsoleProblems, trackDocumentLoads } from './helpers'

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false })

  test('saving restyles the whole document', async ({ page }) => {
    await page.goto('/settings')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'system')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    await page.getByLabel('Dark').check()
    await page.getByLabel('Language').selectOption('de')
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page).toHaveURL(/\/settings$/)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
    await expect(page.getByRole('link', { name: 'Startseite' })).toBeVisible()
    await expect(page.getByLabel('Dark')).toBeChecked()

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  test('the first server render already has the saved preferences', async ({
    page,
  }) => {
    await page.goto('/settings')
    await page.getByLabel('Light').check()
    await page.getByLabel('Language').selectOption('pt')
    await page.getByRole('button', { name: 'Save' }).click()

    // The raw HTML, before any script could have changed it.
    const html = await (await page.context().request.get('/')).text()

    expect(html).toMatch(/<html[^>]*data-theme="light"/)
    expect(html).toMatch(/<html[^>]*lang="pt"/)
    expect(html).toContain('Início')
  })
})

test('saving updates the document without a page load', async ({ page }) => {
  const problems = trackConsoleProblems(page)
  const documents = trackDocumentLoads(page)

  await page.goto('/settings')
  await page.getByLabel('Dark').check()
  await page.getByLabel('Language').selectOption('de')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await expect(page.getByRole('link', { name: 'Startseite' })).toBeVisible()
  expect(documents).toHaveLength(1)
  expect(problems).toEqual([])
})

test.describe('the theme', () => {
  const dark = 'rgb(18, 26, 18)'
  const light = 'rgb(255, 255, 255)'

  test('follows the browser while it is on system', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveCSS('background-color', dark)

    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('html')).toHaveCSS('background-color', light)
  })

  test('overrides the browser once chosen', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/settings')
    await page.getByLabel('Light').check()
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.locator('html')).toHaveCSS('background-color', light)
  })
})

test('a value the form does not offer is a 400 rendered by the module', async ({
  baseURL,
  request,
}) => {
  // Without the page's own origin, React Router answers "Bad Request" before
  // the action runs.
  const response = await request.post('/settings', {
    form: { theme: 'neon', language: 'en' },
    headers: { Origin: new URL(baseURL ?? '').origin },
  })

  expect(response.status()).toBe(400)
  expect(await response.text()).toContain('Settings could not be saved')
})
