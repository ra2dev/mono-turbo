import { Button, Input } from '@repo/ui'
import {
  type ActionFunctionArgs,
  data,
  Form,
  isRouteErrorResponse,
  type LoaderFunctionArgs,
  type MetaFunction,
  redirect,
  useActionData,
  useLoaderData,
  useRouteError,
} from 'react-router'
import { chat } from '../api/chat.server'
import styles from './chat.module.css'

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => [
  { title: loaderData ? `${loaderData.conversation.title} · Chat` : 'Chat' },
]

export function loader({ params }: LoaderFunctionArgs) {
  return { conversation: chat.get(params.conversationId) }
}

export async function action({ params, request, url }: ActionFunctionArgs) {
  const message = (await request.formData()).get('message')
  const text = typeof message === 'string' ? message.trim() : ''
  if (!text) {
    return data({ error: 'Write a message first.' }, { status: 400 })
  }

  chat.send(params.conversationId, text)
  // Post, redirect, get: a reload does not send the message again, with or
  // without JavaScript. `url` is the page's address; `request.url` can carry
  // React Router's `.data` suffix.
  return redirect(url.pathname)
}

export default function Conversation() {
  const { conversation } = useLoaderData<typeof loader>()
  const actionData = useActionData<typeof action>()

  return (
    <section aria-label={conversation.title}>
      <h2 className={styles.title}>{conversation.title}</h2>
      <ul aria-live="polite" className={styles.messages}>
        {conversation.messages.map((message) => (
          <li
            className={`${styles.message} ${styles[message.role]}`}
            key={message.id}
          >
            {message.text}
          </li>
        ))}
      </ul>
      {/* The key clears the field once the sent message arrives. */}
      <Form
        className={styles.composer}
        key={conversation.messages.length}
        method="post"
      >
        <Input
          autoComplete="off"
          error={actionData?.error}
          label="Message"
          name="message"
        />
        <Button htmlType="submit">Send</Button>
      </Form>
    </section>
  )
}

export function ErrorBoundary() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <p>Conversation not found.</p>
  }
  throw error
}
