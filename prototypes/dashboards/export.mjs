import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const configFile = fileURLToPath(new URL('./vite.config.js', import.meta.url))
const bundle = await build({ configFile, build: { write: false } })
const output = (Array.isArray(bundle) ? bundle[0] : bundle).output
const code = output.find((f) => f.type === 'chunk' && f.isEntry).code
const style = output.find((f) => f.fileName.endsWith('.css')).source
const html = output.find((f) => f.fileName === 'index.html').source
if (output.length !== 3) throw new Error('Expected a single script, stylesheet and HTML document')
const fontFiles = [
  './assets/Cormorant-OFL.txt',
  './assets/Manrope-OFL.txt',
  '../../node_modules/@fontsource-variable/inter/LICENSE',
  '../../node_modules/@fontsource/dm-serif-display/LICENSE',
]
const fontNotices = await Promise.all(
  fontFiles.map((file) => readFile(new URL(file, import.meta.url), 'utf8')),
)
const page = html
  .replace(/<script[^>]*src=[^>]*><\/script>/, '')
  .replace(/<link[^>]*stylesheet[^>]*>/, () => '<style>' + style + '</style>')
  .replace(
    '</body>',
    () => '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script></body>',
  )
const notices = fontNotices.join('\n\n').replaceAll('--', '—')
await writeFile(
  process.argv[2] || 'RoomEase-Dashboards.html',
  page + '\n<!-- Font licenses\n' + notices + '\n-->',
)
