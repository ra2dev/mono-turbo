import { type ActionFunctionArgs, redirect } from 'react-router'
import { auth } from '../../../entities/user/index.server'

export async function action({ request }: ActionFunctionArgs) {
  const { headers } = await auth.api.signOut({
    headers: request.headers,
    returnHeaders: true,
  })
  // Signed out now, so the root middleware sends this on to sign in.
  return redirect('/', {
    headers: headers.getSetCookie().map((cookie) => ['Set-Cookie', cookie]),
  })
}
