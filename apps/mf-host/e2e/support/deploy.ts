import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const chatRoot = path.resolve(import.meta.dirname, '../../../mf-chat')

/** Builds the chat remote into its `dist`, the directory the test server serves. */
export function buildChat(args: string[] = []) {
  execFileSync('pnpm', ['exec', 'vite', 'build', ...args], {
    cwd: chatRoot,
    stdio: 'pipe',
  })
}

/** Replaces text in a chat source file and returns a function that undoes it. */
export function editChatSource(file: string, from: string, to: string) {
  const target = path.join(chatRoot, file)
  const original = readFileSync(target, 'utf8')
  if (!original.includes(from))
    throw new Error(`"${from}" not found in ${file}`)
  writeFileSync(target, original.replace(from, to))
  return () => writeFileSync(target, original)
}

/** Copies the current `dist` aside and returns a function that puts it back. */
export function backupChatDist() {
  const backup = mkdtempSync(path.join(os.tmpdir(), 'mf-chat-dist-'))
  const dist = path.join(chatRoot, 'dist')
  cpSync(dist, backup, { recursive: true })
  return () => {
    rmSync(dist, { recursive: true, force: true })
    cpSync(backup, dist, { recursive: true })
    rmSync(backup, { recursive: true, force: true })
  }
}

export { chatRoot }
