import type { NavigationItem } from '@repo/shell'

// Where each module is mounted. `routes.ts` and the navigation both read this,
// so a URL prefix is chosen in one place, and never by the module itself.
export const mountPoints = {
  chat: 'chat',
  settings: 'settings',
  translate: 'translate',
  videoEditor: 'video-editor',
} as const

export const navigation: NavigationItem[] = [
  { to: `/${mountPoints.chat}`, label: 'Chat' },
  { to: `/${mountPoints.translate}`, label: 'Translate' },
  { to: `/${mountPoints.videoEditor}`, label: 'Video editor' },
  { to: `/${mountPoints.settings}`, label: 'Settings' },
]
