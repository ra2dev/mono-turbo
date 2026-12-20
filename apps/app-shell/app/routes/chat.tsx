import { App, loader } from '@repo/mod-chat'
import type { Route } from './+types/chat'

// The module is bundled with the shell, so its loader runs in the browser.
export function clientLoader({ request, params }: Route.ClientLoaderArgs) {
  return loader({ request, params })
}

export default function Chat({ loaderData }: Route.ComponentProps) {
  return <App basePath="/chat" data={loaderData} />
}
