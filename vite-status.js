import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import routes from './page-routes.json' with { type: 'json' }

const known = new RegExp('^(?:' + routes.join('|') + ')$', 'i')

// Only handle document navigations. Vite still owns HMR, assets and the PHP proxy.
export function pageStatus(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (/^\/(403|404|500|503)$/.test(path)) return Number(path.slice(1))
  return known.test(path) ? 200 : 404
}

function install(server) {
  const { root, build } = server.config
  const preview = !server.transformIndexHtml
  const index = resolve(root, preview ? build.outDir : '.', 'index.html')
  server.middlewares.use(async (req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) || !req.headers.accept?.includes('text/html')) return next()
    const path = req.url.split('?')[0]
    if (/^\/(?:backend|api|assets|images|src|node_modules|@[^/]+)(\/|$)/.test(path) || path === '/favicon.svg') return next()
    const status = pageStatus(path)
    if (status === 200 && !preview) return next()
    try {
      const html = await readFile(index, 'utf8')
      const body = preview ? html.replaceAll('="./', '="/') : await server.transformIndexHtml('/index.html', html)
      if (status === 503) res.setHeader('Retry-After', '300')
      res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(req.method === 'HEAD' ? undefined : body)
    } catch (error) {
      next(error)
    }
  })
}

export default { name: 'roomease-status', configureServer: install, configurePreviewServer: install }
