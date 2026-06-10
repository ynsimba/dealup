import { Helmet } from 'react-helmet-async'
import {
  SITE_NAME,
  SITE_TAGLINE,
  absoluteUrl,
  buildPageTitle,
  DEFAULT_OG_IMAGE,
} from '@/lib/seo'

type JsonLd = Record<string, unknown> | Record<string, unknown>[]

export interface SeoHeadProps {
  title?: string
  description?: string
  path?: string
  image?: string
  type?: 'website' | 'article' | 'product'
  robots?: string
  noindex?: boolean
  jsonLd?: JsonLd
}

export function SeoHead({
  title,
  description = SITE_TAGLINE,
  path,
  image,
  type = 'website',
  robots,
  noindex = false,
  jsonLd,
}: SeoHeadProps) {
  const pageTitle = buildPageTitle(title)
  const canonical = path ? absoluteUrl(path) : undefined
  const ogImage = image ? absoluteUrl(image) : absoluteUrl(DEFAULT_OG_IMAGE)
  const robotsContent =
    robots ?? (noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large')

  const jsonLdItems = jsonLd
    ? Array.isArray(jsonLd)
      ? jsonLd
      : [jsonLd]
    : []

  return (
    <Helmet>
      <html lang="fr" />
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robotsContent} />
      <meta name="author" content={SITE_NAME} />

      {canonical && <link rel="canonical" href={canonical} />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="fr_FR" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      {canonical && <meta property="og:url" content={canonical} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {jsonLdItems.map((item, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(item)}
        </script>
      ))}
    </Helmet>
  )
}
