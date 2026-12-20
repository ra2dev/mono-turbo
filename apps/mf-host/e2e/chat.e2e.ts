import { expect, test, waitForChatHydration } from './fixtures'

// Check 2: the remote's ./loader supplies server-rendered data. JavaScript is
// off, so everything below came from the server.
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the loader data is in the server HTML', async ({ page }) => {
    await page.goto('/chat/lisbon')

    await expect(
      page.getByRole('heading', { name: 'A weekend in Lisbon' })
    ).toBeVisible()
    await expect(page.getByText('Start with Alfama')).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Pasta for four' })
    ).toBeVisible()
  })

  test('the loader sees the URL', async ({ page }) => {
    await page.goto('/chat/pasta')
    await expect(page.getByText('320 grams')).toBeVisible()
    await page.goto('/chat/nope')
    await expect(page.getByText('Conversation not found.')).toBeVisible()
    await page.goto('/chat')
    await expect(page.getByText('Select a conversation.')).toBeVisible()
  })
})

// Check 3: /chat/:conversationId hydrates without warnings.
test('a deep link hydrates without console output', async ({ page }) => {
  const output: string[] = []
  page.on('pageerror', (error) => output.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      output.push(`${message.type()}: ${message.text()}`)
    }
  })

  await page.goto('/chat/lisbon')
  await waitForChatHydration(page)
  await page.getByLabel('Message').fill('Hello there')
  await page.getByRole('button', { name: 'Send' }).click()

  await expect(page.getByText('Hello there')).toBeVisible()
  await expect(
    page.getByText('You said "Hello there". This is a mocked reply.')
  ).toBeVisible()
  expect(output).toEqual([])
})

test('every chat URL hydrates cleanly', async ({ page }) => {
  const output: string[] = []
  page.on('pageerror', (error) => output.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      output.push(message.text())
    }
  })

  for (const url of ['/chat', '/chat/welcome', '/chat/pasta', '/chat/nope']) {
    await page.goto(url)
    await page.waitForLoadState('networkidle')
  }
  expect(output).toEqual([])
})

test('conversations switch on the server-loaded data', async ({ page }) => {
  await page.goto('/chat/welcome')
  await waitForChatHydration(page)
  await page.getByRole('link', { name: 'A weekend in Lisbon' }).click()
  await expect(page.getByText('Start with Alfama')).toBeVisible()
  await page.getByRole('link', { name: 'Getting started' }).click()
  await expect(page.getByText('I am a mocked assistant')).toBeVisible()
})

// Check 4: remote CSS is in the server HTML.
test('remote CSS is linked in the server HTML', async ({ request }) => {
  const html = await (await request.get('/chat/lisbon')).text()
  const head = html.slice(0, html.indexOf('</head>'))

  expect(head).toMatch(
    /<link[^>]*href="http:\/\/localhost:4174\/assets\/App-[\w-]+\.css"[^>]*>/
  )
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the remote renders styled', async ({ page }) => {
    await page.goto('/chat/lisbon')
    const send = page.getByRole('button', { name: 'Send' })

    // The @repo/ui Button is green and the chat layout is a grid.
    await expect(send).toHaveCSS('background-color', 'rgb(0, 128, 0)')
    await expect(page.locator('nav[aria-label="Conversations"]')).toBeVisible()
    expect(
      await page
        .locator('nav[aria-label="Conversations"]')
        .evaluate(
          (nav) => getComputedStyle(nav.parentElement as Element).display
        )
    ).toBe('grid')
  })
})
