import { Hono } from 'hono'
import { cors } from 'hono/cors'

import { buildApiInfo, renderApiInfoHtml } from './api-info.ts'
import { createV2App, v2Endpoints } from './v2/app.ts'
import { createV3App, handleV3Error } from './v3/app.ts'
import { selectMediaType } from './v3/lib/negotiate.ts'

export function createApp(skillMd: string) {
  const app = new Hono()
  // Versioned routers handle their own CORS and OPTIONS responses.
  app.route('/v3', createV3App())
  app.route('/v2', createV2App())

  app.use('*', cors({ allowMethods: ['GET', 'HEAD', 'POST', 'OPTIONS'], exposeHeaders: ['*'] }))
  app.get('/endpoints', (c) => c.json(v2Endpoints))
  app.get('/', (c) => {
    const info = buildApiInfo()
    const mediaType = selectMediaType(c.req.header('accept'), ['application/json', 'text/html'])
    c.header('Vary', 'Accept')
    return mediaType === 'text/html'
      ? c.html(renderApiInfoHtml(info, new URL(c.req.url).origin))
      : c.json({ ...info, endpoints: v2Endpoints })
  })
  app.get('/health', (c) => c.text('ok'))
  app.get('/favicon.ico', (c) => c.redirect('https://image.viki.moe/share/60s.png'))
  app.get('/skill.md', (c) => c.body(skillMd, 200, { 'Content-Type': 'text/markdown; charset=utf-8' }))

  app.onError(handleV3Error())
  app.notFound((c) => c.json({ error: { code: 'NOT_FOUND', message: '接口不存在' } }, 404))

  return app
}
