import {
  defaultPreferences,
  languages,
  type RootLoaderData,
  themes,
} from '@repo/shell'
import {
  parsePreferencesForm,
  serializePreferences,
} from '@repo/shell/preferences.server'
import { Button } from '@repo/ui'
import {
  type ActionFunctionArgs,
  Form,
  type MetaFunction,
  redirect,
  useRouteLoaderData,
} from 'react-router'
import styles from '../settings.module.css'

export const meta: MetaFunction = () => [{ title: 'Settings' }]

export async function action({ request, url }: ActionFunctionArgs) {
  const preferences = parsePreferencesForm(await request.formData())

  // Post, redirect, get, so it works without JavaScript. React Router sees the
  // cookie and loads the root route's data again, which restyles the page.
  return redirect(url.pathname, {
    headers: { 'Set-Cookie': await serializePreferences(preferences) },
  })
}

const themeLabels = { system: 'System', light: 'Light', dark: 'Dark' }

export default function Settings() {
  const { theme, language } =
    useRouteLoaderData<RootLoaderData>('root')?.preferences ??
    defaultPreferences

  return (
    <main>
      <h1>Settings</h1>
      <Form className={styles.form} method="post">
        <fieldset className={styles.group}>
          <legend>Theme</legend>
          {themes.map((value) => (
            <label className={styles.option} key={value}>
              <input
                defaultChecked={value === theme}
                name="theme"
                type="radio"
                value={value}
              />{' '}
              {themeLabels[value]}
            </label>
          ))}
        </fieldset>
        <label>
          Language
          <select
            className={styles.select}
            defaultValue={language}
            name="language"
          >
            {languages.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Button htmlType="submit">Save</Button>
      </Form>
    </main>
  )
}

export function ErrorBoundary() {
  return (
    <main>
      <h1>Settings could not be saved</h1>
      <p>Choose one of the listed themes and languages.</p>
    </main>
  )
}
