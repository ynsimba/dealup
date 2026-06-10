import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listingService } from '@/services/listing.service'
import { categoryService, favoriteService } from '@/services'
import type { ListingFilters } from '@/types'
import type { ListingAvailabilityStatus } from '@/lib/listing-availability'
import { useAuth } from './useAuth'

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.getCategories,
    staleTime: 1000 * 60 * 30,
  })
}

export function useListings(filters: ListingFilters = {}) {
  const { user, isAdmin } = useAuth()
  const viewer = { userId: user?.id, isAdmin }
  return useQuery({
    queryKey: ['listings', filters, user?.id, isAdmin],
    queryFn: () => listingService.getListings(filters, viewer),
  })
}

export function useListing(id: string) {
  const { user, isAdmin } = useAuth()
  const viewer = { userId: user?.id, isAdmin }
  return useQuery({
    queryKey: ['listing', id, user?.id, isAdmin],
    queryFn: () => listingService.getListing(id, viewer),
    enabled: !!id,
  })
}

export function useUserListings() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['user-listings', user?.id],
    queryFn: () => listingService.getUserListings(user!.id),
    enabled: !!user,
  })
}

export function useFavorites() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: () => favoriteService.getFavorites(user!.id),
    enabled: !!user,
  })
}

export function useToggleFavorite() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (listingId: string) => favoriteService.toggleFavorite(user!.id, listingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      queryClient.invalidateQueries({ queryKey: ['listing'] })
    },
  })
}

export function useCreateListing() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ listing, asDraft }: { listing: Parameters<typeof listingService.createListing>[0]; asDraft?: boolean }) =>
      listingService.createListing(listing, asDraft),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}

export function useUpdateListing() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof listingService.updateListing>[1] }) =>
      listingService.updateListing(id, updates),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['user-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      queryClient.invalidateQueries({ queryKey: ['listing', id] })
    },
  })
}

export function useDeleteListing() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: listingService.deleteListing,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}

export function useUpdateListingAvailability() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      availability,
    }: {
      id: string
      availability: ListingAvailabilityStatus
    }) => listingService.updateAvailability(id, availability),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      queryClient.invalidateQueries({ queryKey: ['listing'] })
    },
  })
}

export function useFlashSaleListings(limit = 12) {
  const { user, isAdmin } = useAuth()
  const viewer = { userId: user?.id, isAdmin }
  return useQuery({
    queryKey: ['flash-sale-listings', limit, user?.id, isAdmin],
    queryFn: () => listingService.getFlashSaleListings(limit, viewer),
    staleTime: 1000 * 60 * 2,
  })
}

export function useSetFlashSale() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      listingId,
      enabled,
      endsAt,
      badge,
      sortOrder,
    }: {
      listingId: string
      enabled: boolean
      endsAt?: string | null
      badge?: string | null
      sortOrder?: number
    }) => listingService.setFlashSale(listingId, enabled, { endsAt, badge, sortOrder }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flash-sale-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-flash-sales'] })
      queryClient.invalidateQueries({ queryKey: ['admin-flash-candidates'] })
      queryClient.invalidateQueries({ queryKey: ['admin-all-listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}
