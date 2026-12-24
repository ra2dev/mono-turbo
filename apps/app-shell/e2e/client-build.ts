import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const clientBuild = fileURLToPath(new URL('../build/client', import.meta.url))

function* files(directory: string): Generator<string> {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else yield path
  }
}

export const clientAssets = () =>
  [...files(clientBuild)].filter((path) => /\.(js|css)$/.test(path))

export const read = (path: string) => readFileSync(path, 'utf8')

// Found by content, so that it does not depend on how the build names chunks.
export const editorChunks = () =>
  clientAssets().filter(
    (path) => path.endsWith('.js') && read(path).includes('Export (mock)')
  )
