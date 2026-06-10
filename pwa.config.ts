import type { VitePWAOptions } from 'vite-plugin-pwa'

const APP_ICON = 'icon.png'
const APP_ICON_SIZE = '418x418'

export const pwaOptions: Partial<VitePWAOptions> = {
  registerType: 'autoUpdate',
  injectRegister: 'script-defer',
  filename: 'service-worker.js',
  manifestFilename: 'manifest.webmanifest',
  includeAssets: [APP_ICON, 'offline.html', 'push-handler.js'],
  manifest: {
    id: '/',
    name: 'DEALUP — Marketplace',
    short_name: 'DEALUP',
    description: 'Marketplace sécurisée pour acheter, vendre et louer en RDC',
    theme_color: '#6366f1',
    background_color: '#0f172a',
    display: 'standalone',
    display_override: ['standalone', 'browser'],
    orientation: 'portrait-primary',
    scope: '/',
    start_url: '/',
    lang: 'fr',
    dir: 'ltr',
    categories: ['shopping', 'business'],
    icons: [
      {
        src: APP_ICON,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: APP_ICON,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: APP_ICON,
        sizes: APP_ICON_SIZE,
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Rechercher',
        short_name: 'Recherche',
        url: '/search',
        icons: [{ src: APP_ICON, sizes: APP_ICON_SIZE, type: 'image/png' }],
      },
      {
        name: 'Messages',
        short_name: 'Messages',
        url: '/messages',
        icons: [{ src: APP_ICON, sizes: APP_ICON_SIZE, type: 'image/png' }],
      },
      {
        name: 'Publier une annonce',
        short_name: 'Publier',
        url: '/listings/new',
        icons: [{ src: APP_ICON, sizes: APP_ICON_SIZE, type: 'image/png' }],
      },
    ],
  },
  workbox: {
    importScripts: ['push-handler.js'],
    globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
    navigateFallback: '/index.html',
    navigateFallbackDenylist: [/^\/auth\/callback/, /^\/auth\/reset-password/],
    cleanupOutdatedCaches: true,
    clientsClaim: true,
    skipWaiting: true,
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'google-fonts-stylesheets',
          expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
        },
      },
      {
        urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'google-fonts-webfonts',
          expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
        },
      },
      {
        urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'supabase-images',
          expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 7 },
        },
      },
      {
        urlPattern: /^https:\/\/.*\.supabase\.co\/(rest|auth)\/.*/i,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'supabase-api',
          networkTimeoutSeconds: 8,
          expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
        },
      },
    ],
  },
  devOptions: {
    enabled: false,
  },
}
