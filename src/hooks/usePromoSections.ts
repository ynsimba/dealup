import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listingService } from '@/services/listing.service'
import { useAuth } from './useAuth'
import { useListings } from './useListings'

export type PromoFeature = 'super_deal' | 'top_trend'

function usePromoViewer() {
  const { user, isAdmin } = useAuth()
  return { userId: user?.id, isAdmin }
}

export function usePromoSuperDeals(limit = 6) {
  const viewer = usePromoViewer()
  const promoQuery = useQuery({
    queryKey: ['promo-super-deals', limit, viewer.userId, viewer.isAdmin],
    queryFn: () => listingService.getPromoSuperDeals(limit, viewer),
    staleTime: 1000 * 60 * 2,
  })
  const fallbackQuery = useListings({ sort_by: 'price_asc', limit })

  const listings =
    promoQuery.data && promoQuery.data.length > 0
      ? promoQuery.data
      : fallbackQuery.data?.data?.slice(0, limit) ?? []

  return {
    listings,
    isLoading: promoQuery.isLoading || (promoQuery.data?.length === 0 && fallbackQuery.isLoading),
    isCurated: (promoQuery.data?.length ?? 0) > 0,
  }
}

export function usePromoTopTrends(limit = 6) {
  const viewer = usePromoViewer()
  const promoQuery = useQuery({
    queryKey: ['promo-top-trends', limit, viewer.userId, viewer.isAdmin],
    queryFn: () => listingService.getPromoTopTrends(limit, viewer),
    staleTime: 1000 * 60 * 2,
  })
  const fallbackQuery = useListings({ sort_by: 'popular', limit })

  const listings =
    promoQuery.data && promoQuery.data.length > 0
      ? promoQuery.data
      : fallbackQuery.data?.data?.slice(0, limit) ?? []

  return {
    listings,
    isLoading: promoQuery.isLoading || (promoQuery.data?.length === 0 && fallbackQuery.isLoading),
    isCurated: (promoQuery.data?.length ?? 0) > 0,
  }
}

export function useSetPromoFeature() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      listingId,
      feature,
      enabled,
      sortOrder,
      discountPercent,
    }: {
      listingId: string
      feature: PromoFeature
      enabled: boolean
      sortOrder?: number
      discountPercent?: number | null
    }) =>
      listingService.setPromoFeature(listingId, feature, enabled, {
        sortOrder,
        discountPercent,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promo-super-deals'] })
      queryClient.invalidateQueries({ queryKey: ['promo-top-trends'] })
      queryClient.invalidateQueries({ queryKey: ['admin-promo-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-promo-candidates'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}
