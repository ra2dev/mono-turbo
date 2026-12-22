import { expect, test } from 'vitest'
import { loader } from '../healthz.route'

test('the health check answers ok and is never cached', async () => {
  const response = loader()

  expect(response.status).toBe(200)
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(await response.json()).toEqual({ status: 'ok' })
})
