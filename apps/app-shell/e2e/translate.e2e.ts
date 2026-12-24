import { expect, test } from '@playwright/test'
import {
  trackConsoleProblems,
  trackDataRequests,
  trackDocumentLoads,
} from './helpers'

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false })

  test('a shared URL renders its result on the server', async ({ page }) => {
    await page.goto('/translate?text=Good+morning&from=en&to=de')

    await expect(page.getByRole('region', { name: 'Result' })).toContainText(
      'Guten morgen'
    )
    await expect(page.getByLabel('Text')).toHaveValue('Good morning')
    await expect(page.getByLabel('To')).toHaveValue('de')
  })

  test('the form puts its state in the URL', async ({ page }) => {
    await page.goto('/translate')
    await page.getByLabel('Text').fill('thank you')
    await page.getByLabel('To').selectOption('es')
    await page.getByRole('button', { name: 'Translate' }).click()

    await expect(page).toHaveURL(/\/translate\?text=thank\+you&from=en&to=es$/)
    await expect(page.getByRole('region', { name: 'Result' })).toContainText(
      'Gracias'
    )
  })
})

test('translating navigates in the browser and keeps the result in the URL', async ({
  page,
}) => {
  const problems = trackConsoleProblems(page)
  const documents = trackDocumentLoads(page)
  const dataRequests = trackDataRequests(page)

  await page.goto('/translate')
  await page.getByLabel('Text').fill('hello')
  await page.getByLabel('To').selectOption('fr')
  await page.getByRole('button', { name: 'Translate' }).click()

  await expect(page.getByRole('region', { name: 'Result' })).toContainText(
    'Bonjour'
  )
  await expect(page).toHaveURL(/text=hello&from=en&to=fr/)
  expect(documents).toHaveLength(1)
  expect(dataRequests.length).toBeGreaterThan(0)
  expect(problems).toEqual([])

  await page.goBack()
  await expect(page.getByRole('region', { name: 'Result' })).toHaveCount(0)
})

test('the target language starts as the preferred language', async ({
  page,
}) => {
  await page.goto('/settings')
  await page.getByLabel('Language').selectOption('pt')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt')

  await page.getByRole('link', { name: 'Translate', exact: true }).click()

  await expect(page.getByLabel('To')).toHaveValue('pt')
})

test('an unsupported language is a 400 rendered by the module', async ({
  page,
}) => {
  const response = await page.goto('/translate?text=hello&to=xx')

  expect(response?.status()).toBe(400)
  await expect(page.getByRole('alert')).toHaveText(
    'That language is not supported.'
  )
})
