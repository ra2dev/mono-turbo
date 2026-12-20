import { NavLink } from 'react-router'
import styles from './chat.module.css'
import type { ChatLoaderData } from './contract'

export function ConversationList({
  basePath,
  conversations,
}: Pick<ChatLoaderData, 'conversations'> & { basePath: string }) {
  return (
    <nav aria-label="Conversations">
      <ul className={styles.list}>
        {conversations.map(({ id, title }) => (
          <li key={id}>
            <NavLink className={styles.item} to={`${basePath}/${id}`}>
              {title}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
