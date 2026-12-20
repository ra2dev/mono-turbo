import type { ChatLoaderArgs, ChatLoaderData } from './contract'
import { conversations } from './mock'

export default async function loader({
  params,
}: ChatLoaderArgs): Promise<ChatLoaderData> {
  const conversationId = params['*']?.split('/')[0]

  return {
    conversations: conversations.map(({ id, title }) => ({ id, title })),
    conversation: conversations.find(({ id }) => id === conversationId) ?? null,
  }
}
