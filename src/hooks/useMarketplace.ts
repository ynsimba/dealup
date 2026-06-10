import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { sellerService } from '@/services/seller.service'
import { offerService } from '@/services/offer.service'
import { searchAlertService } from '@/services/search-alert.service'
import { sponsoredService } from '@/services/sponsored.service'
import { gdprService } from '@/services/gdpr.service'
import { pushService } from '@/services/push.service'
import { mfaService } from '@/services/mfa.service'
import { listingService } from '@/services/listing.service'
import type { ListingFilters, OfferStatus } from '@/types'
import { useAuth } from './useAuth'

export function useSellerProfile(sellerId: string) {
  return useQuery({
    queryKey: ['seller-profile', sellerId],
    queryFn: () => sellerService.getPublicProfile(sellerId),
    enabled: !!sellerId,
  })
}

export function useSellerListings(sellerId: string) {
  return useQuery({
    queryKey: ['seller-listings', sellerId],
    queryFn: () => sellerService.getSellerListings(sellerId),
    enabled: !!sellerId,
  })
}

export function useSellerReviews(sellerId: string) {
  return useQuery({
    queryKey: ['seller-reviews', sellerId],
    queryFn: () => sellerService.getReviews(sellerId),
    enabled: !!sellerId,
  })
}

export function useCreateReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: sellerService.createReview,
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['seller-reviews', vars.sellerId] })
      queryClient.invalidateQueries({ queryKey: ['seller-profile', vars.sellerId] })
    },
  })
}

export function useListingOffers(listingId: string) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['listing-offers', listingId, user?.id],
    queryFn: () => offerService.getListingOffers(listingId),
    enabled: !!listingId && !!user,
  })
}

export function useMyOffers() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['my-offers', user?.id],
    queryFn: () => offerService.getMyOffers(user!.id),
    enabled: !!user,
  })
}

export function useCreateOffer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: offerService.createOffer,
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['listing-offers', vars.listingId] })
      queryClient.invalidateQueries({ queryKey: ['my-offers'] })
    },
  })
}

export function useRespondToOffer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      offerId,
      status,
      counterAmount,
    }: {
      offerId: string
      status: OfferStatus
      counterAmount?: number
    }) => offerService.respondToOffer(offerId, status, counterAmount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listing-offers'] })
      queryClient.invalidateQueries({ queryKey: ['my-offers'] })
    },
  })
}

export function useSearchAlerts() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['search-alerts', user?.id],
    queryFn: () => searchAlertService.getAlerts(user!.id),
    enabled: !!user,
  })
}

export function useCreateSearchAlert() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  return useMutation({
    mutationFn: ({ name, filters }: { name: string; filters: ListingFilters }) =>
      searchAlertService.createAlert(user!.id, name, filters),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['search-alerts'] }),
  })
}

export function useToggleSearchAlert() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ alertId, isActive }: { alertId: string; isActive: boolean }) =>
      searchAlertService.toggleAlert(alertId, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['search-alerts'] }),
  })
}

export function useDeleteSearchAlert() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: searchAlertService.deleteAlert,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['search-alerts'] }),
  })
}

export function useSponsoredListings(limit = 8) {
  return useQuery({
    queryKey: ['sponsored-listings', limit],
    queryFn: () => sponsoredService.getSponsoredListings(limit),
    staleTime: 1000 * 60 * 5,
  })
}

export function useSetSponsored() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      listingId,
      enabled,
      until,
      sortOrder,
    }: {
      listingId: string
      enabled: boolean
      until?: string | null
      sortOrder?: number
    }) => sponsoredService.setSponsored(listingId, enabled, { until, sortOrder }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sponsored-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-all-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}

export function usePublishDraft() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: listingService.publishDraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}

export function useExportUserData() {
  return useMutation({ mutationFn: gdprService.exportData })
}

export function useDeleteAccount() {
  return useMutation({ mutationFn: gdprService.deleteAccount })
}

export function useMfaFactors() {
  return useQuery({
    queryKey: ['mfa-factors'],
    queryFn: () => mfaService.listFactors(),
  })
}

export { pushService, mfaService }
