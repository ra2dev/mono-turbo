import { expect, test } from './fixtures'
import { backupChatDist, buildChat, editChatSource } from './support/deploy'
import { type HostProcess, startHost } from './support/host-process'

const TITLE = '<h2 className={styles.title}>{conversation.title}</h2>'
const TITLE_V2 = '<h2 className={styles.title}>{conversation.title} (v2)</h2>'

let restoreDist: () => void
let host: HostProcess | undefined

test.beforeEach(() => {
  restoreDist = backupChatDist()
})

test.afterEach(async () => {
  await host?.stop()
  host = undefined
  restoreDist()
})

// React separates adjacent text nodes with comments; drop them to compare text.
async function html(url: string) {
  return (await (await fetch(url)).text()).replaceAll('<!-- -->', '')
}

function deployV2() {
  const undo = editChatSource('src/ConversationView.tsx', TITLE, TITLE_V2)
  try {
    buildChat()
  } finally {
    undo()
  }
}

// Check 5: a redeployed remote appears without restarting the host.
test('a redeployed remote appears without a host restart', async ({
  page,
}, testInfo) => {
  host = await startHost(4183, { MF_MANIFEST_MAX_AGE_MS: '1000' })
  const pid = host.pid
  const url = `${host.url}/chat/lisbon`

  expect(await html(url)).not.toContain('(v2)')

  deployV2()
  const deployedAt = Date.now()
  await expect
    .poll(async () => (await html(url)).includes('A weekend in Lisbon (v2)'), {
      timeout: 20_000,
    })
    .toBe(true)
  testInfo.annotations.push({
    type: 'time to appear',
    description: `${Date.now() - deployedAt} ms (manifest max age 1000 ms)`,
  })

  // The same process answered both times, and the browser gets the new build too.
  expect(() => process.kill(pid, 0)).not.toThrow()
  const output: string[] = []
  page.on('pageerror', (error) => output.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      output.push(message.text())
    }
  })
  await page.goto(url)
  await expect(
    page.getByRole('heading', { name: 'A weekend in Lisbon (v2)' })
  ).toBeVisible()
  expect(output).toEqual([])
})

// Check 6: during a redeploy the server and the browser use the same version.
// The host renders from the build it holds (v1) while the remote's files are
// already v2, so the browser, which reads the manifest itself, gets v2.
// KNOWN FAILURE, recorded in plans/module-federation.md: React reports a
// hydration mismatch (#418). `test.fail` keeps the suite green and turns red
// the day the host starts pinning the browser to the version it rendered.
test.fail(
  'server and browser use the same remote version during a redeploy',
  async ({ page }) => {
    host = await startHost(4184, { MF_MANIFEST_MAX_AGE_MS: '600000' })
    const url = `${host.url}/chat/lisbon`
    expect(await html(url)).not.toContain('(v2)')

    deployV2()
    const serverTitle = (await html(url)).includes('(v2)') ? 'v2' : 'v1'

    const output: string[] = []
    page.on('pageerror', (error) => output.push(error.message))
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        output.push(message.text())
      }
    })
    await page.goto(url)
    await page.waitForLoadState('networkidle')
    const browserTitle = (await page.locator('h2').textContent())?.includes(
      '(v2)'
    )
      ? 'v2'
      : 'v1'

    expect({ browserTitle, output }).toEqual({
      browserTitle: serverTitle,
      output: [],
    })
  }
)
