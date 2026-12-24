import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '../env.server'
import * as schema from './schema'

// Idle connections must not keep a server that got SIGTERM from exiting.
const pool = new Pool({
  connectionString: env.databaseUrl,
  allowExitOnIdle: true,
})

export const db = drizzle(pool, { schema })
