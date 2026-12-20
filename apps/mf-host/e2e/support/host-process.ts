import { type ChildProcess, spawn } from 'node:child_process'
import path from 'node:path'

const hostRoot = path.resolve(import.meta.dirname, '../..')

export type HostProcess = {
  url: string
  pid: number
  stop: () => Promise<void>
}

/** Starts another production host server, e.g. to begin from a cold cache. */
export async function startHost(
  port: number,
  env: Record<string, string> = {}
): Promise<HostProcess> {
  const child: ChildProcess = spawn(
    'node_modules/.bin/react-router-serve',
    ['./build/server/index.js'],
    {
      cwd: hostRoot,
      env: { ...process.env, ...env, PORT: String(port) },
      stdio: 'ignore',
    }
  )
  const url = `http://localhost:${port}`

  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      await fetch(url)
      break
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }

  return {
    url,
    pid: child.pid ?? 0,
    stop: () =>
      new Promise((resolve) => {
        child.once('exit', () => resolve())
        child.kill()
      }),
  }
}
