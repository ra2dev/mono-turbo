import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import { expect, test } from './fixtures'
import { backupChatDist, buildChat, chatRoot } from './support/deploy'
import { startHost } from './support/host-process'

const uiSource = path.resolve(chatRoot, '../../libs/ui/src')
const GREEN = 'rgb(0, 128, 0)'
const BLUE = 'rgb(0, 0, 255)'

async function expectButtonColors(
  page: import('@playwright/test').Page,
  host: string,
  chat: string,
  baseUrl = ''
) {
  await page.goto(`${baseUrl}/chat/lisbon`)
  await expect(page.getByRole('button', { name: 'Host button' })).toHaveCSS(
    'background-color',
    host
  )
  await expect(page.getByRole('button', { name: 'Send' })).toHaveCSS(
    'background-color',
    chat
  )
}

// Check 8: two versions of @repo/ui on one page do not clash.
test('the same @repo/ui version in host and chat renders as designed', async ({
  page,
}) => {
  await expectButtonColors(page, GREEN, GREEN)
})

test('different @repo/ui versions keep their own styles', async ({ page }) => {
  const restoreDist = backupChatDist()
  // Inside the chat package so the copy resolves react from its node_modules.
  const copy = mkdtempSync(path.join(chatRoot, '.ui-v2-'))
  const config = path.join(chatRoot, 'vite.ui-v2.config.ts')
  try {
    cpSync(uiSource, copy, { recursive: true })
    const button = path.join(copy, 'components/Button/button.module.css')
    writeFileSync(
      button,
      readFileSync(button, 'utf8').replace(
        'background: green;',
        'background: blue;'
      )
    )
    writeFileSync(
      config,
      `import { mergeConfig } from 'vite'
import base from './vite.config'

export default mergeConfig(base, {
  resolve: { alias: { '@repo/ui': ${JSON.stringify(copy)} } },
})
`
    )
    buildChat(['--config', config])

    // A fresh host: the shared one holds the previous build's stylesheet link.
    const host = await startHost(4191)
    try {
      await expectButtonColors(page, GREEN, BLUE, host.url)
    } finally {
      await host.stop()
    }
  } finally {
    rmSync(copy, { recursive: true, force: true })
    rmSync(config, { force: true })
    restoreDist()
  }
})
