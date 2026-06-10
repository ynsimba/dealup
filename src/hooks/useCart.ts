import { useCartStore, type CartItem } from '@/store'
import type { Listing } from '@/types'

function listingToCartItem(listing: Pick<Listing, 'id' | 'title' | 'price' | 'currency' | 'listing_type' | 'images'>): Omit<CartItem, 'addedAt'> {
  const primaryImage = listing.images?.find((img) => img.is_primary) || listing.images?.[0]
  return {
    listingId: listing.id,
    title: listing.title,
    price: listing.price,
    currency: listing.currency,
    listing_type: listing.listing_type,
    imageUrl: primaryImage?.url ?? null,
  }
}

export function useCart() {
  const items = useCartStore((s) => s.items)
  const addItem = useCartStore((s) => s.addItem)
  const removeItem = useCartStore((s) => s.removeItem)
  const clearCart = useCartStore((s) => s.clearCart)
  const isInCart = useCartStore((s) => s.isInCart)

  return {
    items,
    count: items.length,
    addListing: (listing: Pick<Listing, 'id' | 'title' | 'price' | 'currency' | 'listing_type' | 'images'>) =>
      addItem(listingToCartItem(listing)),
    removeItem,
    clearCart,
    isInCart,
  }
}
