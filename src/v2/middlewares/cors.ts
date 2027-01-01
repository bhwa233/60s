import type { MiddlewareHandler } from 'hono'

import type { AppEnv } from '../core/env.ts'

export function cors(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    await next()

    c.res.headers.set('Access-Control-Allow-Origin', '*')
    c.res.headers.set('Access-Control-Allow-Headers', '*, Authorization')
    c.res.headers.set('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS, PUT, PATCH, DELETE')
    c.res.headers.set('Access-Control-Expose-Headers', '*')
  }
}
