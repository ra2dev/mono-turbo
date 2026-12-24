import { randomBytes } from 'node:crypto'

// A command is not the server, so it needs no `PORT`. Set before the import,
// which reads the configuration.
process.env.NODE_ENV ??= 'development'
const { createAuth } = await import('../app/entities/user/index.server')

const [email, name] = process.argv.slice(2)
if (!email || !name) {
  throw new Error('Usage: pnpm user:create <email> <name>')
}

const chosen = process.env.USER_PASSWORD
const password = chosen ?? randomBytes(18).toString('base64url')
await createAuth({ allowSignUp: true }).api.signUpEmail({
  body: { email, name, password },
})

console.log(`Created ${email}`)
if (!chosen) console.log(`Password: ${password}`)
