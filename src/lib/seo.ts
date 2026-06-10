import type { Listing } from '@/types'

export const SITE_NAME = 'DEALUP'
export const SITE_TAGLINE = 'Marketplace sécurisée pour acheter, vendre et louer'
export const DEFAULT_OG_IMAGE = '/icon.png'

export const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : 'https://dealup.com')

export function absoluteUrl(path = ''): string {
  if (!path) return SITE_URL
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function truncateMeta(text: string, maxLength = 160): string {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (cleaned.length <= maxLength) return cleaned
  return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`
}

export function buildPageTitle(title?: string): string {
  if (!title) return `${SITE_NAME} — ${SITE_TAGLINE}`
  return `${title} | ${SITE_NAME}`
}

export const SEO_PAGES = {
  home: {
    title: 'Acheter, vendre et louer en toute sécurité',
    description:
      'Marketplace avec vérification KYC. Découvrez les annonces, ventes flash et offres près de chez vous en République Démocratique du Congo et en Afrique.',
    path: '/',
  },
  search: {
    title: 'Toutes les annonces',
    description:
      'Parcourez les annonces de vente et location sur DEALUP. Filtrez par catégorie, prix et localisation.',
    path: '/search',
  },
  flashSearch: {
    title: 'Ventes flash',
    description:
      'Offres limitées dans le temps sur DEALUP. Profitez des ventes flash avant qu’il ne soit trop tard.',
    path: '/search?flash=1',
  },
  terms: {
    title: "Conditions d'utilisation",
    description: "Conditions générales d'utilisation de la plateforme DEALUP.",
    path: '/terms',
  },
  privacy: {
    title: 'Politique de confidentialité',
    description: 'Comment DEALUP collecte, utilise et protège vos données personnelles.',
    path: '/privacy',
  },
} as const

const NOINDEX_PREFIXES = [
  '/auth',
  '/dashboard',
  '/admin',
  '/messages',
  '/notifications',
]

const NOINDEX_EXACT = new Set(['/listings/new'])

export function shouldNoIndex(pathname: string): boolean {
  if (NOINDEX_EXACT.has(pathname)) return true
  if (NOINDEX_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return true
  }
  if (/^\/dashboard\/listings\/[^/]+\/edit$/.test(pathname)) return true
  return false
}

export function isListingDetailPath(pathname: string): boolean {
  return /^\/listings\/[^/]+$/.test(pathname) && pathname !== '/listings/new'
}

export function buildListingSeo(listing: Listing) {
  const primaryImage =
    listing.images?.find((img) => img.is_primary)?.url ||
    listing.images?.[0]?.url ||
    absoluteUrl(DEFAULT_OG_IMAGE)

  const location = [listing.city, listing.location].filter(Boolean).join(', ')
  const priceLabel = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: listing.currency,
    maximumFractionDigits: 0,
  }).format(listing.price)

  const description = truncateMeta(
    location
      ? `${listing.description} — ${location}`
      : listing.description || `${listing.title} sur DEALUP`
  )

  return {
    title: `${listing.title} — ${priceLabel}`,
    description,
    path: `/listings/${listing.id}`,
    image: primaryImage,
    noindex: listing.status !== 'approved',
    jsonLd: buildListingProductJsonLd(listing, primaryImage),
  }
}

export function buildListingProductJsonLd(listing: Listing, imageUrl: string) {
  const availability =
    listing.is_available && listing.availability_status !== 'sold'
      ? 'https://schema.org/InStock'
      : 'https://schema.org/OutOfStock'

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: listing.title,
    description: truncateMeta(listing.description, 500),
    image: imageUrl,
    sku: listing.id,
    category: listing.category?.name,
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/listings/${listing.id}`),
      priceCurrency: listing.currency,
      price: listing.price,
      availability,
      itemCondition:
        listing.condition === 'new'
          ? 'https://schema.org/NewCondition'
          : 'https://schema.org/UsedCondition',
    },
  }
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl(DEFAULT_OG_IMAGE),
    description: SITE_TAGLINE,
  }
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_TAGLINE,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${absoluteUrl('/search')}?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

export const SITEMAP_STATIC_PATHS = [
  '/',
  '/search',
  '/search?flash=1',
  '/terms',
  '/privacy',
] as const
