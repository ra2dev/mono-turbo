import { relative } from '@react-router/dev/routes'

const { route } = relative(import.meta.dirname)

// Runs in Node when the app builds, so it imports no components. See the chat
// page for why the path is '' and the id is explicit.
export const translateRoutes = [
  route('', 'ui/translate.route.tsx', { id: 'translate/translate' }),
]
