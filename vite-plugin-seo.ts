import fs from 'fs'
import path from 'path'
import type { Plugin } from 'vite'

const STATIC_PATHS: { loc: string; changefreq: string; priority: string }[] = [
  { loc: '/', changefreq: 'daily', priority: '1.0' },
  { loc: '/search', changefreq: 'hourly', priority: '0.9' },
  { loc: '/search?flash=1', changefreq: 'hourly', priority: '0.8' },
  { loc: '/terms', changefreq: 'monthly', priority: '0.3' },
  { loc: '/privacy', changefreq: 'monthly', priority: '0.3' },
]

function buildRobotsTxt(siteUrl: string): string {
  return `User-agent: *
Allow: /
Disallow: /auth/
Disallow: /dashboard/
Disallow: /admin/
Disallow: /messages/
Disallow: /notifications/
Disallow: /listings/new

Sitemap: ${siteUrl}/sitemap.xml
`
}

function buildSitemap(siteUrl: string): string {
  const urls = STATIC_PATHS.map(
    ({ loc, changefreq, priority }) => `  <url>
    <loc>${siteUrl}${loc === '/' ? '' : loc}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
  ).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
}

export function seoStaticFilesPlugin(siteUrl: string): Plugin {
  const base = siteUrl.replace(/\/$/, '')

  const writeFiles = (outDir: string) => {
    fs.writeFileSync(path.join(outDir, 'robots.txt'), buildRobotsTxt(base))
    fs.writeFileSync(path.join(outDir, 'sitemap.xml'), buildSitemap(base))
  }

  return {
    name: 'dealup-seo-static',
    closeBundle() {
      writeFiles(path.resolve(process.cwd(), 'dist'))
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/robots.txt') {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end(buildRobotsTxt(base))
          return
        }
        if (req.url === '/sitemap.xml') {
          res.setHeader('Content-Type', 'application/xml; charset=utf-8')
          res.end(buildSitemap(base))
          return
        }
        next()
      })
    },
  }
}
