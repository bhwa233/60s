import { expect, it } from 'vitest'
import { createApp } from '../src/app.ts'

const app = createApp('# API')

it('keeps legacy discovery in sync with the v2 index', async () => {
  const response = await app.request('/endpoints')
  expect(response.status).toBe(200)
  const paths = await response.json()
  expect(paths).toEqual(expect.arrayContaining(['/v2/60s', '/v2/exchange_rate', '/v2/ncm-rank/:id', '/v2/color']))
  for (const path of ['/', '/v2']) {
    expect(await (await app.request(path)).json()).toMatchObject({ endpoints: paths })
  }
})

it.each(['/', '/health', '/skill.md', '/endpoints', '/v2', '/v2/hash', '/v3', '/v3/openapi.json'])(
  'allows cross-origin requests to %s',
  async (path) => {
    const origin = 'https://example.org'
    const res = await app.request(path, { headers: { origin } })
    expect(res.headers.get('access-control-allow-origin')).toBe('*')
    const method = path === '/v2/hash' ? 'POST' : 'GET'
    const preflight = await app.request(path, {
      method: 'OPTIONS',
      headers: {
        origin,
        'access-control-request-method': method,
        'access-control-request-headers': 'Authorization, Content-Type',
      },
    })
    expect(preflight.ok).toBe(true)
    expect(preflight.headers.get('access-control-allow-origin')).toBe('*')
    expect(preflight.headers.get('access-control-allow-methods')).toContain(method)
    expect(preflight.headers.get('access-control-allow-headers')).toContain('Authorization')
    if (path === '/v2/hash') expect(preflight.headers.get('allow')).toContain('POST')
  },
)
