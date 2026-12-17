import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [react()],
  server: { fs: { allow: [fileURLToPath(new URL('../../', import.meta.url))] } },
  build: { assetsInlineLimit: 5000000, cssCodeSplit: false },
})
