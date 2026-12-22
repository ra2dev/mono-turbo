import { relative } from '@react-router/dev/routes'

const { index, route } = relative(import.meta.dirname)

// Runs in Node when the app builds, so it imports no components. The root
// route has the path '' so that `prefix()` gives it the mount path, and links
// inside the module resolve against it. Ids are explicit because the default
// is the absolute file path, which differs per machine and ends up in the
// build output.
export const chatRoutes = [
  route('', 'routes/layout.tsx', { id: 'chat/layout' }, [
    index('routes/index.tsx', { id: 'chat/index' }),
    route(':conversationId', 'routes/conversation.tsx', {
      id: 'chat/conversation',
    }),
  ]),
]
