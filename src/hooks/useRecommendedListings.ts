import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listingService } from '@/services/listing.service'
import { useAuth } from './useAuth'
import { useFavorites } from './useListings'
import { useVisitorPreferencesStore } from '@/store/visitor-preferences'
import {
  hasPersonalizationData,
  rankListingsByPreferences,
} from '@/lib/recommendations'

const CANDIDATE_POOL_SIZE = 72

export function useRecommendedListings(limit = 12) {
  const { user, isAdmin } = useAuth()
  const viewer = { userId: user?.id, isAdmin }
  const preferences = useVisitorPreferencesStore((s) => s.preferences)
  const { data: favorites } = useFavorites()

  const { data: pool, isLoading } = useQuery({
    queryKey: ['recommendation-pool', user?.id, isAdmin],
    queryFn: async () => {
      const [popular, newest, affordable] = await Promise.all([
        listingService.getListings({ sort_by: 'popular', limit: CANDIDATE_POOL_SIZE }, viewer),
        listingService.getListings({ sort_by: 'newest', limit: CANDIDATE_POOL_SIZE }, viewer),
        listingService.getListings({ sort_by: 'price_asc', limit: 36 }, viewer),
      ])

      const merged = [...popular.data, ...newest.data, ...affordable.data]
      const byId = new Map(merged.map((listing) => [listing.id, listing]))
      return [...byId.values()]
    },
    staleTime: 1000 * 60 * 3,
  })

  const favoriteIds = useMemo(
    () => new Set((favorites ?? []).map((fav) => fav.listing_id)),
    [favorites]
  )

  const listings = useMemo(() => {
    const favoriteListings = (favorites ?? [])
      .map((fav) => fav.listing)
      .filter((listing): listing is NonNullable<typeof listing> => !!listing)
    const mergedPool = new Map((pool ?? []).map((listing) => [listing.id, listing]))
    for (const listing of favoriteListings) {
      mergedPool.set(listing.id, listing)
    }
    const candidates = [...mergedPool.values()]
    if (candidates.length === 0) return []

    if (!hasPersonalizationData(preferences)) {
      return candidates
        .slice()
        .sort((a, b) => b.favorites_count - a.favorites_count || b.views_count - a.views_count)
        .slice(0, limit)
    }

    return rankListingsByPreferences(candidates, preferences, favoriteIds, limit)
  }, [pool, preferences, favoriteIds, limit])

  const isPersonalized = hasPersonalizationData(preferences)

  return {
    listings,
    isLoading,
    isPersonalized,
  }
}
