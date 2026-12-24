import { relative } from '@react-router/dev/routes'

const { index } = relative(import.meta.dirname)

// Runs in Node when the app builds, so it imports no components. See the chat
// page for why the id is explicit.
export const homeRoutes = [index('ui/home.route.tsx', { id: 'home/home' })]
