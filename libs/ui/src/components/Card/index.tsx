import type { HTMLAttributes, ReactNode } from 'react'
import styles from './card.module.css'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Rendered as the card heading. Omit for a heading-less card. */
  title?: string
  children?: ReactNode
}

export const Card = ({ title, children, className, ...props }: CardProps) => {
  const classes = [styles.card, className].filter(Boolean).join(' ')

  return (
    <div {...props} className={classes}>
      {title ? <h3 className={styles.title}>{title}</h3> : null}
      <div className={styles.body}>{children}</div>
    </div>
  )
}

export default Card
