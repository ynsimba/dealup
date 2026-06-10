import path from 'path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { seoStaticFilesPlugin } from './vite-plugin-seo'
import { devSwCleanupPlugin } from './vite-plugin-dev-cleanup'
import { securityHeadersPlugin } from './vite-plugin-security-headers'
import { SECURITY_HEADERS } from './security-headers.config'
import { pwaOptions } from './pwa.config'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = env.VITE_SITE_URL || 'https://dealup.com'
  const base = env.VITE_BASE_PATH || '/'

  return {
  base,
  preview: {
    headers: SECURITY_HEADERS,
  },
  plugins: [
    securityHeadersPlugin(),
    devSwCleanupPlugin(),
    react(),
    tailwindcss(),
    seoStaticFilesPlugin(siteUrl),
    VitePWA(pwaOptions),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}})
