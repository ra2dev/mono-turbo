import { execFileSync } from 'node:child_process'
import { type FullConfig, request } from '@playwright/test'
import { Client } from 'pg'
import { user } from './user'

async function query(url: URL, text: string, values: string[] = []) {
  const client = new Client({ connectionString: url.href })
  await client.connect()
  try {
    return await client.query(text, values)
  } finally {
    await client.end()
  }
}

async function createDatabase(url: URL) {
  const name = url.pathname.slice(1)
  const server = new URL('/postgres', url)
  const found = await query(
    server,
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [name]
  )
  if (found.rowCount === 0) await query(server, `CREATE DATABASE "${name}"`)
}

const run = (script: string, args: string[] = [], env = {}) =>
  execFileSync('pnpm', [script, ...args], {
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })

/** A migrated database with one user, and that user's session for the specs. */
export default async function setup(config: FullConfig) {
  const url = new URL(process.env.DATABASE_URL ?? '')
  await createDatabase(url)
  run('db:migrate')
  await query(url, 'DELETE FROM "user" WHERE email = $1', [user.email])
  run('user:create', [user.email, user.name], { USER_PASSWORD: user.password })

  const { baseURL, storageState } = config.projects[0]?.use ?? {}
  const context = await request.newContext({ baseURL })
  const response = await context.post('/login', {
    form: { email: user.email, password: user.password },
  })
  if (!response.ok()) throw new Error(`Sign-in failed: ${response.status()}`)
  await context.storageState({ path: storageState as string })
  await context.dispose()
}
