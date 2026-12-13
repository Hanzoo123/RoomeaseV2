import test from 'node:test'
import assert from 'node:assert/strict'
import { pageStatus } from '../vite-status.js'
import deployment from '../vercel.json' with { type: 'json' }
import routes from '../page-routes.json' with { type: 'json' }

test('Vercel and the PHP/Vite page manifest agree on every route pattern', () => {
  const pattern = '/(?:' + routes.map((path) => path.slice(1)).join('|') + ')/*'
  assert.ok(deployment.routes.some(({ src, dest }) => src === pattern && dest === '/index.html'))
})

test('existing deep links, unknown pages and explicit errors keep their document status', () => {
  for (const [status, paths] of [
    [200, ['/', '/rooms', '/rooms/compare/', '/rooms/sunrise/1', '/auth/google', '/admin/dashboard', '/boarder/messages/6',
      '/landlord/listings/db-1/rooms/new', '/landlord/add-listing', '/boarder/rooms/sunrise', '/landlord/notifications']],
    [403, ['/403', '/403/']],
    [404, ['/404', '/missing', '/old.html', '/boarder/nothing', '/landlord/listings/a/rooms', '/rooms/a/b/c']],
    [500, ['/500']],
    [503, ['/503/']],
  ]) {
    for (const path of paths) {
      assert.equal(pageStatus(path), status, path)
      const rule = deployment.routes.find(({ src }) => src && new RegExp('^' + src + '$').test(path))
      assert.equal(rule?.dest, '/index.html', path)
      assert.equal(rule.status ?? 200, status, path)
      if (status === 503) assert.equal(rule.headers['Retry-After'], '300')
    }
  }
})
