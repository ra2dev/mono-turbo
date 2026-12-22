import {
  index,
  prefix,
  type RouteConfig,
  route,
} from '@react-router/dev/routes'
import { chatRoutes } from '@repo/mod-chat/routes'
import { settingsRoutes } from '@repo/mod-settings/routes'
import { translateRoutes } from '@repo/mod-translate/routes'
import { videoEditorRoutes } from '@repo/mod-video-editor/routes'
import { mountPoints } from './navigation'

export default [
  index('routes/home.tsx'),
  route('healthz', 'routes/healthz.ts'),
  ...prefix(mountPoints.chat, chatRoutes),
  ...prefix(mountPoints.settings, settingsRoutes),
  ...prefix(mountPoints.translate, translateRoutes),
  ...prefix(mountPoints.videoEditor, videoEditorRoutes),
] satisfies RouteConfig
