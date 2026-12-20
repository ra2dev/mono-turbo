import { Suspense, use } from 'react'
import { data, isRouteErrorResponse, useRouteError } from 'react-router'
import { loadRemoteModule } from '../mf/load-remote'
import { loadRemoteComponent, peekRemoteComponent } from '../mf/remote-module'
import { getRemoteSnapshot } from '../mf/remote-snapshot.server'
import { chat } from '../mf/remotes'
import type { Route } from './+types/chat'

// The contract with the chat remote: `./loader` and `./App`. The host treats the
// loader's result as opaque and hands it to the app.
type ChatLoader = (args: {
  request: Request
  params: Route.LoaderArgs['params']
}) => Promise<unknown>
type ChatAppProps = { data: unknown; basePath: string }

export async function loader({ request, params }: Route.LoaderArgs) {
  try {
    const snapshot = await getRemoteSnapshot(chat)
    const { default: chatLoader } = await loadRemoteModule<{
      default: ChatLoader
    }>('chat/loader')
    // Resolve the app before rendering starts, so the server HTML holds the
    // chat itself and not the Suspense fallback.
    await loadRemoteComponent<ChatAppProps>('chat/App', snapshot.version)
    return { ...snapshot, data: await chatLoader({ request, params }) }
  } catch (error) {
    console.error('[mf] chat is unavailable', error)
    throw data('Chat is unavailable', { status: 503 })
  }
}

function RemoteChat({ version, data }: Route.ComponentProps['loaderData']) {
  const { default: ChatApp } =
    peekRemoteComponent<ChatAppProps>('chat/App', version) ??
    use(loadRemoteComponent<ChatAppProps>('chat/App', version))
  return <ChatApp basePath="/chat" data={data} />
}

export default function Chat({ loaderData }: Route.ComponentProps) {
  return (
    <>
      {loaderData.css.map((href) => (
        // Outside the Suspense boundary: a stylesheet inside it makes React
        // hold the boundary back and stream it, so no-JavaScript clients would
        // only ever see the fallback. Here React hoists it into <head>.
        <link href={href} key={href} precedence="chat" rel="stylesheet" />
      ))}
      <Suspense fallback={<p>Loading chat…</p>}>
        <RemoteChat {...loaderData} />
      </Suspense>
    </>
  )
}

export function ErrorBoundary() {
  const error = useRouteError()
  return (
    <section role="alert">
      <h2>Chat is unavailable</h2>
      <p>
        {isRouteErrorResponse(error) && error.status === 503
          ? 'The chat service is not responding.'
          : 'Chat could not be shown.'}{' '}
        The rest of the app still works.
      </p>
    </section>
  )
}
