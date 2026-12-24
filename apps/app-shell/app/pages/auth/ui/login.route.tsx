import { Button, Card, Input } from '@repo/ui'
import {
  type ActionFunctionArgs,
  data,
  Form,
  type LoaderFunctionArgs,
  redirect,
  useActionData,
  useNavigation,
} from 'react-router'
import { auth } from '../../../entities/user/index.server'
import { redirectTarget } from '../model/redirect-target'

const forwarded = ['origin', 'cookie', 'user-agent', 'x-forwarded-for']

export async function loader({ request, url }: LoaderFunctionArgs) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (session)
    throw redirect(redirectTarget(url.searchParams.get('redirectTo')))
  return null
}

export async function action({ request, url }: ActionFunctionArgs) {
  const form = await request.formData()
  const headers = new Headers({ 'content-type': 'application/json' })
  for (const name of forwarded) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  // Through the HTTP handler, not `auth.api`: only the handler rate limits.
  const response = await auth.handler(
    new Request(new URL('/api/auth/sign-in/email', request.url), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: form.get('email'),
        password: form.get('password'),
      }),
    })
  )

  if (response.status === 429) {
    return data({ error: 'Too many attempts. Try again shortly.' }, 429)
  }
  if (response.status === 400 || response.status === 401) {
    return data({ error: 'Wrong email or password.' }, response.status)
  }
  if (!response.ok) {
    throw new Error(`Sign-in failed with status ${response.status}`)
  }

  return redirect(redirectTarget(url.searchParams.get('redirectTo')), {
    headers: response.headers
      .getSetCookie()
      .map((cookie) => ['Set-Cookie', cookie]),
  })
}

export const meta = () => [{ title: 'Sign in' }]

export default function Login() {
  const result = useActionData<typeof action>()
  const busy = useNavigation().state !== 'idle'

  return (
    <main>
      <Card title="Sign in">
        <Form method="post">
          <Input
            autoComplete="username"
            label="Email"
            name="email"
            required
            type="email"
          />
          <Input
            autoComplete="current-password"
            label="Password"
            name="password"
            required
            type="password"
          />
          {result ? <p role="alert">{result.error}</p> : null}
          <Button disabled={busy} htmlType="submit">
            Sign in
          </Button>
        </Form>
      </Card>
    </main>
  )
}
