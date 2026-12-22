import type { LoaderFunctionArgs } from 'react-router'
import type { RootLoaderData } from './preferences'
import { readPreferences } from './preferences.server'

// Read on the server for every request, so the first render already has the
// right `<html lang data-theme>`.
export async function loader({
  request,
}: LoaderFunctionArgs): Promise<RootLoaderData> {
  return { preferences: await readPreferences(request) }
}
