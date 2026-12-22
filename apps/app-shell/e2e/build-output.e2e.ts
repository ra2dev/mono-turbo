import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const clientBuild = fileURLToPath(new URL('../build/client', import.meta.url))

function* files(directory: string): Generator<string> {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else yield path
  }
}

// Strings that exist only in `*.server.ts` files. If one shows up in the
// client build, a loader's data access leaked into the browser bundle.
const serverOnly = [
  'Start with Alfama',
  'tram 28',
  '320 grams',
  'This is a mocked reply',
  'Invalid preferences',
  'wo ist der bahnhof',
]

const clientAssets = () =>
  [...files(clientBuild)].filter((path) => /\.(js|css)$/.test(path))

const read = (path: string) => readFileSync(path, 'utf8')

test('no server code or mock data is in build/client', () => {
  const assets = clientAssets()
  expect(assets.length).toBeGreaterThan(0)

  const leaks = assets.flatMap((path) =>
    serverOnly
      .filter((text) => read(path).includes(text))
      .map((text) => `${path}: ${text}`)
  )
  expect(leaks).toEqual([])
})

// An absolute path in the output means ids or hashes differ between machines.
test('build/client does not name the machine it was built on', () => {
  const root = fileURLToPath(new URL('../../..', import.meta.url))
  const named = clientAssets().filter((path) => read(path).includes(root))

  expect(named).toEqual([])
})

test('the editor is in one chunk that only its own route imports', () => {
  const assets = clientAssets().filter((path) => path.endsWith('.js'))
  const chunks = assets.filter((path) => read(path).includes('Export (mock)'))
  expect(chunks).toHaveLength(1)

  const [chunk] = chunks
  const importers = assets
    .filter((path) => path !== chunk)
    .filter((path) => read(path).includes(basename(chunk ?? '')))

  // The route module imports it dynamically. If a shared chunk or the route
  // manifest named it, other routes could be loading it too.
  expect(importers.map((path) => basename(path))).toEqual([
    expect.stringMatching(/^editor-/),
  ])
})
