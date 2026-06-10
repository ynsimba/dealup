import { useThemeStore } from '@/store'
import { useEffect } from 'react'

export function useTheme() {
  const { theme, toggleTheme, setTheme } = useThemeStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return { theme, toggleTheme, setTheme, isDark: theme === 'dark' }
}

export { useAuth } from './useAuth'
export { useCategories, useListings, useListing, useUserListings, useFavorites, useToggleFavorite, useCreateListing, useUpdateListing, useDeleteListing, useUpdateListingAvailability, useFlashSaleListings, useSetFlashSale } from './useListings'
export { useUpdateProfile, useUploadAvatar } from './useProfile'
export { useCart } from './useCart'
export { useConversations, useMessages, useSendMessage, useNotifications, useMarkNotificationRead, usePinConversation, useHideConversation } from './useMessages'
export { useRecommendedListings } from './useRecommendedListings'
export { usePromoSuperDeals, usePromoTopTrends, useSetPromoFeature } from './usePromoSections'
export type { PromoFeature } from './usePromoSections'
export {
  useSellerProfile,
  useSellerListings,
  useSellerReviews,
  useCreateReview,
  useListingOffers,
  useMyOffers,
  useCreateOffer,
  useRespondToOffer,
  useSearchAlerts,
  useCreateSearchAlert,
  useToggleSearchAlert,
  useDeleteSearchAlert,
  useSponsoredListings,
  useSetSponsored,
  usePublishDraft,
  useExportUserData,
  useDeleteAccount,
  useMfaFactors,
  pushService,
  mfaService,
} from './useMarketplace'
