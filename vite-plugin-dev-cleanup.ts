import type { Plugin } from 'vite'

/** En dev, charge un script externe avant React Refresh pour désenregistrer un SW PWA obsolète. */
export function devSwCleanupPlugin(): Plugin {
  return {
    name: 'dealup-dev-sw-cleanup',
    apply: 'serve',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html.replace(
          /(<head>)\s*/i,
          '$1\n    <script src="/dev-sw-cleanup.js"></script>\n'
        )
      },
    },
  }
}
