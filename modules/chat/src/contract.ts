// The public API between this remote and its host. Host and remote deploy
// independently and their versions mix, so changes here must be additive.
export type Message = {
  id: string
  role: 'user' | 'assistant'
  text: string
}

export type Conversation = {
  id: string
  title: string
  messages: Message[]
}

/** Arguments the host passes to `./loader`; `params['*']` is the path below `/chat`. */
export type ChatLoaderArgs = {
  request: Request
  params: { '*'?: string }
}

/** What `./loader` returns and the host hands to `./App` as its `data` prop. */
export type ChatLoaderData = {
  conversations: Pick<Conversation, 'id' | 'title'>[]
  /** The conversation named in the URL, `null` when none or unknown. */
  conversation: Conversation | null
}

export type ChatAppProps = {
  data: ChatLoaderData
  /** Where the host mounts this remote, e.g. `/chat`. Relative links inside a
   * splat route resolve against the whole URL, so the remote needs it. */
  basePath: string
}
