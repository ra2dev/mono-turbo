import { prefix, type RouteConfig, route } from '@react-router/dev/routes'
import { mountPoints } from './navigation'
import { loginRoutes, logoutRoutes } from './pages/auth/routes'
import { chatRoutes } from './pages/chat/routes'
import { homeRoutes } from './pages/home/routes'
import { settingsRoutes } from './pages/settings/routes'
import { translateRoutes } from './pages/translate/routes'
import { videoEditorRoutes } from './pages/video-editor/routes'

export default [
  ...homeRoutes,
  route('healthz', 'healthz.route.ts'),
  ...prefix(mountPoints.chat, chatRoutes),
  ...prefix(mountPoints.login, loginRoutes),
  ...prefix(mountPoints.logout, logoutRoutes),
  ...prefix(mountPoints.settings, settingsRoutes),
  ...prefix(mountPoints.translate, translateRoutes),
  ...prefix(mountPoints.videoEditor, videoEditorRoutes),
] satisfies RouteConfig
