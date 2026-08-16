import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './button.module.css'

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** Rendered inside the button. */
  children?: ReactNode
  /** Native button type. Named `htmlType` so `type` stays free for variants. */
  htmlType?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary'
}

export const Button = ({
  children,
  htmlType = 'button',
  variant = 'primary',
  className,
  ...props
}: ButtonProps) => {
  const classes = [styles.button, styles[variant], className]
    .filter(Boolean)
    .join(' ')

  return (
    <button type={htmlType} {...props} className={classes}>
      {children}
    </button>
  )
}

export default Button
