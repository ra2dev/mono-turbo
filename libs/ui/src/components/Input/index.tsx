import type { InputHTMLAttributes } from 'react'
import { useId } from 'react'
import styles from './input.module.css'

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  /** Visible label. Required — an unlabelled input is an a11y bug. */
  label: string
  /** Validation message shown below the field. */
  error?: string
}

export const Input = ({ label, error, className, ...props }: InputProps) => {
  const id = useId()
  const errorId = `${id}-error`
  const classes = [styles.input, error && styles.invalid, className]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        {...props}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        className={classes}
        id={id}
      />
      {error ? (
        <span className={styles.error} id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  )
}

export default Input
