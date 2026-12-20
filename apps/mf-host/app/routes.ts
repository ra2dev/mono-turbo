import { index, type RouteConfig, route } from '@react-router/dev/routes'

export default [
  index('routes/home.tsx'),
  // One wildcard per remote: the remote's own <Routes> handles everything below.
  route('chat/*', 'routes/chat.tsx'),
] satisfies RouteConfig
