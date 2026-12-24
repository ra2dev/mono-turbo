// Runs the story tests and the visual comparison in the Linux browser of the
// Playwright image, so that every machine and CI render the same pixels. Extra
// arguments go to Vitest: `pnpm test:visual -u` updates the baselines.
import { execFileSync, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { setTimeout } from 'node:timers/promises'

// The server in the container must have the version of the client.
const { version } = createRequire(import.meta.url)('playwright/package.json')
const docker = (...args) =>
  execFileSync('docker', args, { encoding: 'utf8' }).trim()

const container = docker(
  ...['run', '--detach', '--rm', '--init', '--ipc=host'],
  ...['--user', 'pwuser', '--workdir', '/home/pwuser'],
  ...['--publish', '127.0.0.1::3000'],
  `mcr.microsoft.com/playwright:v${version}-noble`,
  ...['npx', '--yes', `playwright@${version}`, 'run-server'],
  ...['--port', '3000', '--host', '0.0.0.0']
)

try {
  const address = docker('port', container, '3000/tcp').split('\n')[0]
  await untilListening(address)
  const { status, error } = spawnSync(
    'vitest',
    ['run', ...process.argv.slice(2)],
    {
      stdio: 'inherit',
      env: { ...process.env, VISUAL_BROWSER_WS: `ws://${address}/` },
    }
  )
  if (error) throw error
  process.exitCode = status ?? 1
} finally {
  docker('stop', '--time', '1', container)
}

async function untilListening(address) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    try {
      await fetch(`http://${address}/`)
      return
    } catch {
      await setTimeout(250)
    }
  }
  throw new Error(`Playwright did not start:\n${docker('logs', container)}`)
}
