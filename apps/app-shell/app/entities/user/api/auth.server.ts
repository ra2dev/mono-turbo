import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { betterAuth } from 'better-auth/minimal'
import { db } from '../../../shared/db/client.server'
import * as schema from '../../../shared/db/schema'
import { env } from '../../../shared/env.server'

/** `allowSignUp` is for `pnpm user:create`; visitors cannot register. */
export const createAuth = ({ allowSignUp = false } = {}) =>
  betterAuth({
    secret: env.authSecret,
    baseURL: env.authUrl,
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    emailAndPassword: { enabled: true, disableSignUp: !allowSignUp },
    telemetry: { enabled: false },
  })

export const auth = createAuth()
