import type { Listing } from '@/types'

export interface VisitorPreferences {
  categoryIds: Record<string, number>
  categorySlugs: Record<string, number>
  cities: Record<string, number>
  listingTypes: Record<string, number>
  prices: number[]
  viewedListingIds: string[]
  searchQueries: Record<string, number>
  updatedAt: string
}

export const EMPTY_PREFERENCES: VisitorPreferences = {
  categoryIds: {},
  categorySlugs: {},
  cities: {},
  listingTypes: {},
  prices: [],
  viewedListingIds: [],
  searchQueries: {},
  updatedAt: new Date().toISOString(),
}

const MAX_PRICES = 24
const MAX_VIEWED = 60

function bump(map: Record<string, number>, key: string, amount: number) {
  map[key] = (map[key] ?? 0) + amount
}

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().slice(0, 80)
}

export function createPreferencesUpdater(prefs: VisitorPreferences) {
  const next: VisitorPreferences = {
    categoryIds: { ...prefs.categoryIds },
    categorySlugs: { ...prefs.categorySlugs },
    cities: { ...prefs.cities },
    listingTypes: { ...prefs.listingTypes },
    prices: [...prefs.prices],
    viewedListingIds: [...prefs.viewedListingIds],
    searchQueries: { ...prefs.searchQueries },
    updatedAt: new Date().toISOString(),
  }

  return {
    preferences: next,
    recordView(listing: Listing, weight = 3) {
      if (listing.category_id) bump(next.categoryIds, listing.category_id, weight)
      if (listing.category?.slug) bump(next.categorySlugs, listing.category.slug, weight)
      if (listing.city) bump(next.cities, listing.city, weight)
      bump(next.listingTypes, listing.listing_type, weight)
      next.prices = [...next.prices, listing.price].slice(-MAX_PRICES)
      next.viewedListingIds = [
        listing.id,
        ...next.viewedListingIds.filter((id) => id !== listing.id),
      ].slice(0, MAX_VIEWED)
      next.updatedAt = new Date().toISOString()
      return next
    },
    recordFavorite(listing: Listing) {
      return this.recordView(listing, 8)
    },
    recordCategory(slug: string, categoryId?: string) {
      bump(next.categorySlugs, slug, 5)
      if (categoryId) bump(next.categoryIds, categoryId, 5)
      next.updatedAt = new Date().toISOString()
      return next
    },
    recordSearch(query: string) {
      const key = normalizeQuery(query)
      if (!key) return next
      bump(next.searchQueries, key, 2)
      next.updatedAt = new Date().toISOString()
      return next
    },
    recordListingType(type: 'sale' | 'rent') {
      bump(next.listingTypes, type, 4)
      next.updatedAt = new Date().toISOString()
      return next
    },
  }
}

export function hasPersonalizationData(prefs: VisitorPreferences): boolean {
  const signalSum =
    Object.values(prefs.categoryIds).reduce((a, b) => a + b, 0) +
    Object.values(prefs.categorySlugs).reduce((a, b) => a + b, 0) +
    Object.values(prefs.cities).reduce((a, b) => a + b, 0) +
    Object.values(prefs.listingTypes).reduce((a, b) => a + b, 0) +
    Object.values(prefs.searchQueries).reduce((a, b) => a + b, 0) +
    prefs.viewedListingIds.length

  return signalSum >= 3
}

function priceAffinityScore(price: number, samples: number[]): number {
  if (samples.length < 2) return 0
  const sorted = [...samples].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)] ?? price
  if (median <= 0) return 0
  const ratio = Math.abs(price - median) / median
  if (ratio <= 0.25) return 8
  if (ratio <= 0.5) return 5
  if (ratio <= 1) return 2
  return 0
}

function searchAffinityScore(listing: Listing, queries: Record<string, number>): number {
  const title = listing.title.toLowerCase()
  const description = listing.description.toLowerCase()
  let score = 0

  for (const [query, weight] of Object.entries(queries)) {
    if (title.includes(query) || description.includes(query)) {
      score += weight * 2
    }
  }

  return score
}

export function scoreListing(
  listing: Listing,
  prefs: VisitorPreferences,
  favoriteIds: Set<string>
): number {
  let score = 0

  if (favoriteIds.has(listing.id)) score += 40

  score += (prefs.categoryIds[listing.category_id] ?? 0) * 3.5
  if (listing.category?.slug) {
    score += (prefs.categorySlugs[listing.category.slug] ?? 0) * 3.5
  }
  if (listing.city) {
    score += (prefs.cities[listing.city] ?? 0) * 2.5
  }
  score += (prefs.listingTypes[listing.listing_type] ?? 0) * 2

  score += priceAffinityScore(listing.price, prefs.prices)
  score += searchAffinityScore(listing, prefs.searchQueries)

  if (prefs.viewedListingIds.includes(listing.id)) score -= 12

  if (listing.seller?.verification_status === 'verified') score += 1.5
  if (listing.is_flash_sale) score += 2.5

  score += Math.log10(listing.favorites_count + 1) * 2
  score += Math.log10(listing.views_count + 1) * 1.2

  if (listing.published_at) {
    const days = (Date.now() - new Date(listing.published_at).getTime()) / 86_400_000
    if (days <= 3) score += 3
    else if (days <= 14) score += 1.5
  }

  return score
}

export function rankListingsByPreferences(
  listings: Listing[],
  prefs: VisitorPreferences,
  favoriteIds: Set<string>,
  limit: number
): Listing[] {
  const unique = new Map<string, Listing>()
  for (const listing of listings) {
    unique.set(listing.id, listing)
  }

  return [...unique.values()]
    .map((listing) => ({
      listing,
      score: scoreListing(listing, prefs, favoriteIds),
    }))
    .sort((a, b) => b.score - a.score || b.listing.favorites_count - a.listing.favorites_count)
    .slice(0, limit)
    .map(({ listing }) => listing)
}
