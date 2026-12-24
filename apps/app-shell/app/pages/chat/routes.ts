import { relative } from '@react-router/dev/routes'

const { index, route } = relative(import.meta.dirname)

// Runs in Node when the app builds, so it imports no components. The root
// route has the path '' so that `prefix()` gives it the mount path, and links
// inside the page resolve against it. Ids are explicit because the default
// is the absolute file path, which differs per machine and ends up in the
// build output.
export const chatRoutes = [
  route('', 'ui/layout.route.tsx', { id: 'chat/layout' }, [
    index('ui/index.route.tsx', { id: 'chat/index' }),
    route(':conversationId', 'ui/conversation.route.tsx', {
      id: 'chat/conversation',
    }),
  ]),
]
