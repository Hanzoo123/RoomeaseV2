import tailwindcss from '@tailwindcss/vite'
import statusPages from './vite-status.js'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Where the project is served by WAMP (set ROOMEASE_WAMP_URL in .env.local if your
  // folder isn't C:\wamp64\www\RoomeaseV2).
  const env = loadEnv(mode, process.cwd(), '')
  const wamp = new URL(env.ROOMEASE_WAMP_URL || 'http://localhost/RoomeaseV2/')
  let assetBase = './'

  return {
    // The build uses relative paths ('./assets/…') so it works from any folder under
    // C:\wamp64\www; index.php fills in the real folder when it serves the page.
    base: command === 'build' ? './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      statusPages,
      // The two fonts the public site paints its first screen with start downloading with the HTML,
      // instead of after the CSS has been parsed, so the headline doesn't swap fonts a moment later.
      {
        name: 'preload-fonts',
        configResolved(config) {
          assetBase = config.base
        },
        transformIndexHtml: {
          order: 'post',
          handler(html, ctx) {
            if (!ctx.bundle) return
            return Object.keys(ctx.bundle)
              .filter((file) => /(dm-serif-display-latin-400-italic|inter-latin-wght-normal).*\.woff2$/.test(file))
              .map((file) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: assetBase + file }, injectTo: 'head' }))
          },
        },
      },
    ],
    // `npm run dev`: the API and uploaded photos (/backend/…) come from WAMP.
    preview: { host: '127.0.0.1' },
    server: {
      host: '127.0.0.1',
      proxy: {
        '/backend': {
          target: wamp.origin,
          changeOrigin: true,
          rewrite: (path) => wamp.pathname.replace(/\/$/, '') + path,
        },
      },
    },
    // ...and the "Admin or super admin?" link points at WAMP's admin panel.
    define: command === 'serve' && !env.VITE_ADMIN_URL ? { 'import.meta.env.VITE_ADMIN_URL': JSON.stringify(new URL('backend/admin/', wamp).href) } : {},
  }
})
