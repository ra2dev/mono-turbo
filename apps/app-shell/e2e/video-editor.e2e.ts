import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { editorChunks } from './client-build'
import { trackConsoleProblems, trackDocumentLoads } from './helpers'

const sample = fileURLToPath(new URL('./fixtures/sample.webm', import.meta.url))

function isEditorChunk(url: string) {
  return editorChunks().some((path) => url.endsWith(`/${basename(path)}`))
}

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false })

  test('the server renders a placeholder and says what is missing', async ({
    page,
  }) => {
    await page.goto('/video-editor')

    await expect(
      page.getByRole('heading', { name: 'Video editor' })
    ).toBeVisible()
    // `getByText` skips <noscript> by design, so this uses a CSS locator.
    await expect(page.locator('noscript p')).toHaveText(
      'The video editor needs JavaScript.'
    )
    await expect(page.getByLabel('Video file')).toHaveCount(0)
  })
})

test('the server HTML holds the placeholder, not the editor', async ({
  request,
}) => {
  const html = await (await request.get('/video-editor')).text()

  expect(html).toContain('Loading the editor')
  expect(html).not.toContain('Video file')
})

test('the editor loads after hydration, in its own chunk', async ({ page }) => {
  const problems = trackConsoleProblems(page)
  const chunks: string[] = []
  page.on('request', (request) => {
    if (isEditorChunk(request.url())) chunks.push(request.url())
  })

  await page.goto('/video-editor')
  await expect(page.getByLabel('Video file')).toBeVisible()

  expect(chunks).toHaveLength(1)
  expect(problems).toEqual([])
})

test('picks a file, trims it and exports the mock', async ({ page }) => {
  const problems = trackConsoleProblems(page)

  await page.goto('/video-editor')
  await page.getByLabel('Video file').setInputFiles(sample)
  await expect(page.getByText('End: 0:03.0')).toBeVisible()

  await page.getByLabel(/^End/).fill('1.5')
  await page.getByLabel(/^Start/).fill('0.5')
  await expect(page.getByText('End: 0:01.5')).toBeVisible()
  await expect(page.getByText('Start: 0:00.5')).toBeVisible()

  await page.getByRole('button', { name: 'Export (mock)' }).click()

  await expect(page.getByRole('status')).toContainText(
    'Exported sample-trimmed.webm from 0:00.5 to 0:01.5.'
  )
  await expect(page.getByText('Mocked: nothing was re-encoded.')).toBeVisible()
  expect(problems).toEqual([])
})

test('other pages never fetch the editor', async ({ page }) => {
  const fetched: string[] = []
  page.on('request', (request) => fetched.push(request.url()))

  for (const path of ['/', '/chat/lisbon', '/translate', '/settings']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
  }

  expect(fetched.filter(isEditorChunk)).toEqual([])
})

test('reaching the editor from another page loads it without a page load', async ({
  page,
}) => {
  const problems = trackConsoleProblems(page)
  const documents = trackDocumentLoads(page)

  await page.goto('/')
  await page.getByRole('link', { name: 'Video editor' }).click()

  await expect(page.getByLabel('Video file')).toBeVisible()
  expect(documents).toHaveLength(1)
  expect(problems).toEqual([])
})
