import { relative } from '@react-router/dev/routes'

const { route } = relative(import.meta.dirname)

// Runs in Node when the app builds, so it imports no components. See the chat
// page for why the path is '' and the id is explicit.
export const loginRoutes = [
  route('', 'ui/login.route.tsx', { id: 'auth/login' }),
]

export const logoutRoutes = [
  route('', 'ui/logout.route.ts', { id: 'auth/logout' }),
]
