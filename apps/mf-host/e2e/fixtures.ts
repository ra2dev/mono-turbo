import path from 'node:path'
import { test as base, type Page } from '@playwright/test'
import { RemoteServer } from './support/remote-server'

export const chatRoot = path.resolve(import.meta.dirname, '../../mf-chat')
export const CHAT_PORT = 4174

type WorkerFixtures = { remote: RemoteServer }

// The chat remote, served on the port the host is configured to fetch it from.
export const test = base.extend<object, WorkerFixtures>({
  remote: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright requires destructuring
    async ({}, use) => {
      const remote = new RemoteServer(path.join(chatRoot, 'dist'), CHAT_PORT)
      await remote.start()
      await use(remote)
      await remote.stop()
    },
    { scope: 'worker', auto: true },
  ],
})

export { expect } from '@playwright/test'

/** Resolves once React has attached to the chat's links, i.e. hydration finished. */
export async function waitForChatHydration(page: Page) {
  await page.waitForFunction(() => {
    const link = document.querySelector('nav[aria-label="Conversations"] a')
    return (
      link !== null &&
      Object.keys(link).some((key) => key.startsWith('__reactProps'))
    )
  })
}
