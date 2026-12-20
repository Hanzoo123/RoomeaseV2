import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('admin exports use the exact npm-audited JSZip distribution', () => {
  const asset = 'jszip/dist/jszip.min.js'
  assert.ok(readFileSync('backend/admin/plugins/jszip/jszip.min.js').equals(readFileSync('node_modules/' + asset)))
})

test('vendored admin scripts and styles agree with the reviewed inventory', async () => {
  const { createHash } = await import('node:crypto')
  const { readdirSync } = await import('node:fs')
  const inventory = JSON.parse(readFileSync('docs/admin-assets.json', 'utf8'))
  const files = readdirSync('backend/admin/plugins', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(css|js)$/.test(entry.name))
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/').slice('backend/admin/'.length))
  files.push('dist/js/adminlte.min.js', 'dist/css/adminlte.min.css')
  assert.deepEqual(files.sort(), Object.keys(inventory).sort())
  for (const file of files) {
    const source = readFileSync('backend/admin/' + file, 'utf8').replaceAll('\r\n', '\n')
    assert.equal(createHash('sha256').update(source).digest('hex'), inventory[file].sha256, file)
  }
})
