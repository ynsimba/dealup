import fs from 'fs'
import path from 'path'
import type { Plugin } from 'vite'
import { formatNetlifyHeaders } from './security-headers.config'

/** Écrit public/_headers au build pour Netlify / Cloudflare Pages */
export function securityHeadersPlugin(): Plugin {
  return {
    name: 'dealup-security-headers',
    buildStart() {
      const outPath = path.resolve(process.cwd(), 'public/_headers')
      fs.writeFileSync(outPath, formatNetlifyHeaders())
    },
  }
}
