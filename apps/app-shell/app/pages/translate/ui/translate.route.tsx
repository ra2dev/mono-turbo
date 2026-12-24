import { Button } from '@repo/ui'
import {
  Form,
  isRouteErrorResponse,
  Link,
  type LoaderFunctionArgs,
  type MetaFunction,
  useLoaderData,
  useRouteError,
} from 'react-router'
import { usePreferences } from '../../../entities/preferences'
import { readQuery, translate } from '../api/translate.server'
import { languages } from '../model/languages'
import styles from './translate.module.css'

export const meta: MetaFunction = () => [{ title: 'Translate' }]

// The state is in the URL, so a shared link renders its result on the server.
export function loader({ url }: LoaderFunctionArgs) {
  const query = readQuery(url.searchParams)
  const result =
    query.text && query.to
      ? translate({ text: query.text, from: query.from, to: query.to })
      : null

  return { query, result }
}

export default function Translate() {
  const { query, result } = useLoaderData<typeof loader>()
  const preferences = usePreferences()

  return (
    <main>
      <h1>Translate</h1>
      {/* A GET form: the browser puts the fields in the URL, with or without
          JavaScript. */}
      <Form className={styles.form} method="get">
        <label className={styles.field}>
          Text
          <textarea
            className={styles.control}
            defaultValue={query.text}
            name="text"
            rows={4}
          />
        </label>
        <div className={styles.languages}>
          <label className={styles.field}>
            From
            <select
              className={styles.control}
              defaultValue={query.from}
              name="from"
            >
              {languages.map(({ code, label }) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            To
            <select
              className={styles.control}
              defaultValue={query.to ?? preferences.language}
              name="to"
            >
              {languages.map(({ code, label }) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <Button htmlType="submit">Translate</Button>
        </div>
      </Form>
      {result === null ? null : (
        <section aria-label="Result" className={styles.result}>
          <h2>Result</h2>
          <p>{result}</p>
        </section>
      )}
    </main>
  )
}

export function ErrorBoundary() {
  const error = useRouteError()
  if (!isRouteErrorResponse(error) || error.status !== 400) throw error

  return (
    <main>
      <h1>Translate</h1>
      <p role="alert">{String(error.data)}</p>
      <p>
        <Link to=".">Start over</Link>
      </p>
    </main>
  )
}
