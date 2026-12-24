import { type MetaFunction, NavLink, Outlet, useLoaderData } from 'react-router'
import { chat } from '../api/chat.server'
import styles from './chat.module.css'

export const meta: MetaFunction = () => [{ title: 'Chat' }]

export function loader() {
  return { conversations: chat.list() }
}

export default function ChatLayout() {
  const { conversations } = useLoaderData<typeof loader>()

  return (
    <div className={styles.chat}>
      <nav aria-label="Conversations">
        <ul className={styles.list}>
          {conversations.map(({ id, title }) => (
            <li key={id}>
              <NavLink className={styles.item} to={id}>
                {title}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div>
        <Outlet />
      </div>
    </div>
  )
}
