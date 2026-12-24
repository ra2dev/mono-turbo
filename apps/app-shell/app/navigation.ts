// Where each page is mounted. `routes.ts` and the navigation both read this,
// so a URL prefix is chosen in one place, and never by the page itself.
export const mountPoints = {
  chat: 'chat',
  login: 'login',
  logout: 'logout',
  settings: 'settings',
  translate: 'translate',
  videoEditor: 'video-editor',
} as const

export const navigation = [
  { to: `/${mountPoints.chat}`, label: 'Chat' },
  { to: `/${mountPoints.translate}`, label: 'Translate' },
  { to: `/${mountPoints.videoEditor}`, label: 'Video editor' },
  { to: `/${mountPoints.settings}`, label: 'Settings' },
]
