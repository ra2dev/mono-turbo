import path from 'node:path'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { storybookVis } from 'storybook-addon-vis/vitest-plugin'
import { defineConfig } from 'vitest/config'
import { snapshots } from './.storybook/snapshots.ts'

// Set by scripts/visual.mjs. Without it the stories run in the local browser and
// take no snapshots, because fonts render differently on each system.
const wsEndpoint = process.env.VISUAL_BROWSER_WS

export default defineConfig({
  plugins: [
    storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') }),
    wsEndpoint && storybookVis(snapshots),
  ],
  optimizeDeps: {
    // Vitest never bundles `pathe`, which these import and which only resolves
    // from their own folders under pnpm.
    exclude: ['storybook-addon-vis', 'vitest-plugin-vis'],
    // CommonJS, so it has to be bundled.
    include: ['storybook-addon-vis > vitest-plugin-vis > ssim.js'],
  },
  test: {
    name: 'storybook',
    setupFiles: wsEndpoint ? ['./.storybook/visual.setup.ts'] : [],
    browser: {
      enabled: true,
      headless: true,
      // On by default outside CI, where it would resize the snapshots.
      ui: false,
      // Storybook's plugin forbids writes by default; snapshots are files.
      api: { allowWrite: Boolean(wsEndpoint) },
      provider: playwright({
        // Storybook renders a story at 1200x900, and Vitest shrinks it when the
        // window is smaller.
        contextOptions: { viewport: { width: 1920, height: 1080 } },
        // The browser in the container reaches Vitest on this machine.
        connectOptions: wsEndpoint
          ? { wsEndpoint, exposeNetwork: '<loopback>' }
          : undefined,
      }),
      instances: [{ browser: 'chromium' }],
    },
  },
})
